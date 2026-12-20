import { aiErrorCode, type OwnerContext, todayIn } from "@mosaic/sdk";
import { nightsIn, READING_SYSTEM } from "../../domain/vision.ts";
import { SleepError } from "../../domain/errors.ts";
import type { ErrorCode } from "../../shared/errors.ts";
import type { NightFields } from "../../shared/input.ts";
import { MAX_IMAGE_BYTES, MAX_IMAGES, MAX_PENDING } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { isStale, type Picture, type Screenshot } from "../stores/screenshot-store.ts";
import { writeNight } from "./nights.ts";
import { pictureType } from "./pictures.ts";

export interface Upload {
  images: readonly Uint8Array[];
  /** the day of waking to assume when a picture names none, today when left out */
  date?: string | undefined;
}

function picturesOf(images: readonly Uint8Array[]): Picture[] {
  if (images.length === 0 || images.length > MAX_IMAGES) {
    throw new SleepError("SLEEP_PICTURE_REFUSED", "from one to four pictures");
  }
  return images.map((data) => {
    const mime = pictureType(data);
    if (!mime || data.byteLength > MAX_IMAGE_BYTES) {
      throw new SleepError("SLEEP_PICTURE_REFUSED", "PNG, JPEG or WebP up to 4 MB");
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
        title: `Sleep ${date}${pictures.length > 1 ? ` (${index + 1})` : ""}`,
        mime: picture.mime,
        content: picture.data,
        tags: ["sleep"],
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
  if (date > today) throw new SleepError("SLEEP_FUTURE_NIGHT", date);
  const pictures = picturesOf(upload.images);
  if ((await services.screenshots.list(who.userId)).length >= MAX_PENDING) {
    throw new SleepError("SLEEP_BUSY", "too many screenshots wait to be checked");
  }
  const id = await services.atomically(({ screenshots }) =>
    screenshots.add(who.userId, { date, now: services.now() }, pictures),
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
  if (code === "AI_DISABLED" || code === "AI_NOT_CONFIGURED") return "SLEEP_NO_VISION";
  if (code?.endsWith("_SPENT")) return "SLEEP_AI_LIMIT";
  return "SLEEP_READ_FAILED";
}

/** the model gets the pictures and two dates, nothing else the package knows about the owner */
async function askVision(
  services: Services,
  userId: string,
  shot: Screenshot,
  today: string,
): Promise<NightFields[] | null> {
  const images = await services.screenshots.pictures(shot.id);
  const answer = await services.ctx.ai.complete({
    userId,
    role: "vision",
    system: READING_SYSTEM,
    prompt: [
      `Today is ${today}. A picture that says "today" or "last night" means a day counted from it.`,
      `When a picture shows no date, the day of waking is ${shot.date}.`,
    ].join("\n"),
    images,
  });
  return nightsIn(answer.text, { today, date: shot.date });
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
    const nights = await askVision(services, userId, shot, today);
    if (nights && nights.length > 0) {
      await services.screenshots.read(userId, id, nights, services.now());
    } else {
      await services.screenshots.fail(userId, id, "SLEEP_NOT_UNDERSTOOD", services.now());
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
  if (!found) throw new SleepError("SLEEP_NOT_FOUND", "no screenshot with this id");
  return found;
}

export async function retryScreenshot(
  services: Services,
  who: OwnerContext,
  id: string,
): Promise<void> {
  const shot = await mustScreenshot(services, who.userId, id);
  if (shot.status !== "failed" && !isStale(shot, services.now())) {
    throw new SleepError("SLEEP_BUSY", "it is still being read");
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
    throw new SleepError("SLEEP_NOT_FOUND", "no screenshot with this id");
  }
  await services.changed(userId);
}

/** the figures the owner checked, which may differ from what the model read */
export async function acceptScreenshot(
  services: Services,
  who: OwnerContext,
  id: string,
  nights: readonly NightFields[],
): Promise<void> {
  const shot = await mustScreenshot(services, who.userId, id);
  if (shot.status !== "ready") throw new SleepError("SLEEP_BUSY", "not read yet");
  await services.atomically(async (stores) => {
    // the row goes first, so two saves of one window write it once
    if (!(await stores.screenshots.remove(who.userId, id))) {
      throw new SleepError("SLEEP_NOT_FOUND", "already saved");
    }
    for (const night of nights) await writeNight(services, stores, who, night, "screenshot");
  });
  await services.changed(who.userId);
}
