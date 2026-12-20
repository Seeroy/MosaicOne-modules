import { aiErrorCode, type OwnerContext, todayIn } from "@mosaic/sdk";
import { READING_SYSTEM, reportsIn } from "../../domain/vision.ts";
import { ScreenTimeError } from "../../domain/errors.ts";
import type { ErrorCode } from "../../shared/errors.ts";
import type { Report } from "../../shared/input.ts";
import type { Device } from "../../shared/kinds.ts";
import { MAX_IMAGE_BYTES, MAX_IMAGES, MAX_PENDING } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { isStale, type Picture, type Screenshot } from "../stores/screenshot-store.ts";
import { pictureType } from "./pictures.ts";
import { checkReport, settle, writeReport } from "./usage.ts";

export interface Upload {
  images: readonly Uint8Array[];
  /** the day to assume when a picture names none, today when left out */
  date?: string | undefined;
  device?: Device | undefined;
}

function picturesOf(images: readonly Uint8Array[]): Picture[] {
  if (images.length === 0 || images.length > MAX_IMAGES) {
    throw new ScreenTimeError("SCREENTIME_PICTURE_REFUSED", "from one to four pictures");
  }
  return images.map((data) => {
    const mime = pictureType(data);
    if (!mime || data.byteLength > MAX_IMAGE_BYTES) {
      throw new ScreenTimeError("SCREENTIME_PICTURE_REFUSED", "PNG, JPEG or WebP up to 4 MB");
    }
    return { mime, data };
  });
}

/** the library keeps what was uploaded, an isolated package only with the owner's grant */
async function shelve(
  services: Services,
  userId: string,
  date: string,
  pictures: readonly Picture[],
): Promise<void> {
  try {
    for (const [index, picture] of pictures.entries()) {
      await services.ctx.artifacts.create({
        userId,
        kind: "image",
        title: `Screen time ${date}${pictures.length > 1 ? ` (${index + 1})` : ""}`,
        mime: picture.mime,
        content: picture.data,
        tags: ["screentime"],
      });
    }
  } catch (error: unknown) {
    services.ctx.logger.info("a screenshot was not kept in the library", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/** the reading is a long step, so the queue of the core runs it */
export async function uploadScreenshot(
  services: Services,
  who: OwnerContext,
  upload: Upload,
): Promise<{ id: string }> {
  const today = todayIn(who.timeZone, services.now());
  const date = upload.date ?? today;
  if (date > today) throw new ScreenTimeError("SCREENTIME_FUTURE_DAY", date);
  const pictures = picturesOf(upload.images);
  if ((await services.screenshots.list(who.userId)).length >= MAX_PENDING) {
    throw new ScreenTimeError("SCREENTIME_BUSY", "too many screenshots wait to be checked");
  }
  const id = await services.atomically(({ screenshots }) =>
    screenshots.add(
      who.userId,
      { date, device: upload.device ?? null, now: services.now() },
      pictures,
    ),
  );
  try {
    await services.queueReading(who.userId, { id, today });
  } catch (error: unknown) {
    await services.screenshots.remove(who.userId, id);
    throw error;
  }
  await shelve(services, who.userId, date, pictures);
  return { id };
}

function failureOf(error: unknown): ErrorCode {
  const code = aiErrorCode(error);
  if (code === "AI_DISABLED" || code === "AI_NOT_CONFIGURED") return "SCREENTIME_NO_VISION";
  if (code?.endsWith("_SPENT")) return "SCREENTIME_AI_LIMIT";
  return "SCREENTIME_READ_FAILED";
}

async function askVision(
  services: Services,
  userId: string,
  shot: Screenshot,
  today: string,
): Promise<Report[] | null> {
  const images = await services.screenshots.pictures(shot.id);
  const answer = await services.ctx.ai.complete({
    userId,
    role: "vision",
    system: READING_SYSTEM,
    prompt: [
      `Today is ${today}. A picture that says "today" or "yesterday" means a day counted from it.`,
      `When a picture shows no date, the day is ${shot.date}.`,
      ...(shot.device ? [`The device is ${shot.device}.`] : []),
    ].join("\n"),
    images,
  });
  return reportsIn(answer.text, { today, date: shot.date, device: shot.device });
}

/** run by the queue; a delivery that comes twice finds the row taken and does nothing */
export async function readScreenshot(
  services: Services,
  userId: string,
  { id, today }: { id: string; today: string },
): Promise<void> {
  const shot = await services.screenshots.claim(userId, id, services.now());
  if (!shot) return;
  try {
    const reports = await askVision(services, userId, shot, today);
    if (reports && reports.length > 0) {
      await services.screenshots.read(userId, id, reports, services.now());
    } else {
      await services.screenshots.fail(userId, id, "SCREENTIME_NOT_UNDERSTOOD", services.now());
    }
  } catch (error: unknown) {
    services.ctx.logger.warn("a screenshot was not read", {
      error: error instanceof Error ? error.message.slice(0, 300) : "unknown",
    });
    await services.screenshots.fail(userId, id, failureOf(error), services.now());
  }
  await services.changed(userId);
}

async function mustScreenshot(services: Services, userId: string, id: string): Promise<Screenshot> {
  const found = await services.screenshots.find(userId, id);
  if (!found) throw new ScreenTimeError("SCREENTIME_NOT_FOUND", "no screenshot with this id");
  return found;
}

export async function retryScreenshot(
  services: Services,
  who: OwnerContext,
  id: string,
): Promise<void> {
  const shot = await mustScreenshot(services, who.userId, id);
  if (shot.status !== "failed" && !isStale(shot, services.now())) {
    throw new ScreenTimeError("SCREENTIME_BUSY", "it is still being read");
  }
  await services.screenshots.requeue(who.userId, id, services.now());
  await services.queueReading(who.userId, { id, today: todayIn(who.timeZone, services.now()) });
  await services.changed(who.userId);
}

export async function discardScreenshot(
  services: Services,
  userId: string,
  id: string,
): Promise<void> {
  if (!(await services.screenshots.remove(userId, id))) {
    throw new ScreenTimeError("SCREENTIME_NOT_FOUND", "no screenshot with this id");
  }
  await services.changed(userId);
}

/** the figures the owner checked, which may differ from what the model read */
export async function acceptScreenshot(
  services: Services,
  who: OwnerContext,
  id: string,
  reports: readonly Report[],
): Promise<void> {
  const shot = await mustScreenshot(services, who.userId, id);
  if (shot.status !== "ready") throw new ScreenTimeError("SCREENTIME_BUSY", "not read yet");
  const today = todayIn(who.timeZone, services.now());
  for (const report of reports) checkReport(report, today);
  await services.atomically(async (stores) => {
    // the row goes first, so two saves of one window write it once
    if (!(await stores.screenshots.remove(who.userId, id))) {
      throw new ScreenTimeError("SCREENTIME_NOT_FOUND", "already saved");
    }
    for (const report of reports) {
      await writeReport(stores, who.userId, report, "screenshot", "merge");
    }
  });
  await settle(
    services,
    who,
    reports.map((report) => report.date),
  );
}
