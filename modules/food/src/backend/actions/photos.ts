import { aiErrorCode, type OwnerContext } from "@mosaic/sdk";
import { itemsIn, READING_SYSTEM } from "../../domain/vision.ts";
import { FoodError } from "../../domain/errors.ts";
import type { ErrorCode } from "../../shared/errors.ts";
import type { Item, MealFields } from "../../shared/input.ts";
import type { MealKind } from "../../shared/kinds.ts";
import { MAX_IMAGE_BYTES, MAX_IMAGES, MAX_PENDING } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { isStale, type Photo, type PhotoMeal, type Picture } from "../stores/photo-store.ts";
import { checkDay, placeOf, writeMeal } from "./meals.ts";
import { pictureType } from "./pictures.ts";

export interface Upload {
  images: readonly Uint8Array[];
  date?: string | undefined;
  kind?: MealKind | undefined;
  /** the owner's own words about the food, passed to the model */
  hint: string;
}

function picturesOf(images: readonly Uint8Array[]): Picture[] {
  if (images.length === 0 || images.length > MAX_IMAGES) {
    throw new FoodError("FOOD_PICTURE_REFUSED", `from one to ${MAX_IMAGES} pictures`);
  }
  return images.map((data) => {
    const mime = pictureType(data);
    if (!mime || data.byteLength > MAX_IMAGE_BYTES) {
      throw new FoodError("FOOD_PICTURE_REFUSED", "PNG, JPEG or WebP up to 4 MB");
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
        title: `Food ${date}${pictures.length > 1 ? ` (${index + 1})` : ""}`,
        mime: picture.mime,
        content: picture.data,
        tags: ["food"],
      });
    }
  } catch (error: unknown) {
    services.ctx.logger.info("a photo was not kept in the library", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/** the reading is a long step, so the queue of the core runs it */
export async function uploadPhoto(
  services: Services,
  who: OwnerContext,
  upload: Upload,
): Promise<{ id: string }> {
  const meal: PhotoMeal = { ...placeOf(services, who, upload), hint: upload.hint };
  checkDay(services, who, meal.date);
  const pictures = picturesOf(upload.images);
  if ((await services.photos.list(who.userId)).length >= MAX_PENDING) {
    throw new FoodError("FOOD_BUSY", "too many photos wait to be checked");
  }
  const id = await services.atomically(({ photos }) =>
    photos.add(who.userId, meal, pictures, services.now()),
  );
  try {
    await services.queueReading(who.userId, { id, locale: who.locale });
  } catch (error: unknown) {
    await services.photos.remove(who.userId, id);
    throw error;
  }
  await shelve(services, who.userId, meal.date, pictures);
  return { id };
}

function failureOf(error: unknown): ErrorCode {
  const code = aiErrorCode(error);
  if (code === "AI_DISABLED" || code === "AI_NOT_CONFIGURED") return "FOOD_NO_VISION";
  if (code?.endsWith("_SPENT")) return "FOOD_AI_LIMIT";
  return "FOOD_READ_FAILED";
}

/** the model gets the pictures, the language and the owner's hint, no goals and no diary */
async function askVision(
  services: Services,
  userId: string,
  locale: string,
  photo: Photo,
): Promise<Item[] | null> {
  const images = await services.photos.pictures(photo.id);
  const answer = await services.ctx.ai.complete({
    userId,
    role: "vision",
    system: READING_SYSTEM,
    prompt: [
      `Name the items in ${locale === "en" ? "English" : "Russian"}.`,
      ...(photo.hint ? [`The owner's hint: ${photo.hint}`] : []),
    ].join("\n"),
    images,
  });
  return itemsIn(answer.text);
}

/** run by the queue; a delivery that comes twice finds the row taken and does nothing */
export async function readPhoto(
  services: Services,
  userId: string,
  { id, locale }: { id: string; locale: string },
): Promise<void> {
  const photo = await services.photos.claim(userId, id, services.now());
  if (!photo) return;
  try {
    const items = await askVision(services, userId, locale, photo);
    if (items && items.length > 0) {
      await services.photos.read(userId, id, items, services.now());
    } else {
      await services.photos.fail(userId, id, "FOOD_NOT_UNDERSTOOD", services.now());
    }
  } catch (error: unknown) {
    services.ctx.logger.warn("a photo was not read", {
      error: error instanceof Error ? error.message.slice(0, 300) : "unknown",
    });
    await services.photos.fail(userId, id, failureOf(error), services.now());
  }
  await services.changed(userId);
}

async function mustPhoto(services: Services, userId: string, id: string): Promise<Photo> {
  const found = await services.photos.find(userId, id);
  if (!found) throw new FoodError("FOOD_NOT_FOUND", "no photo with this id");
  return found;
}

export async function retryPhoto(services: Services, who: OwnerContext, id: string): Promise<void> {
  const photo = await mustPhoto(services, who.userId, id);
  if (photo.status !== "failed" && !isStale(photo, services.now())) {
    throw new FoodError("FOOD_BUSY", "it is still being read");
  }
  await services.photos.requeue(who.userId, id, services.now());
  await services.queueReading(who.userId, { id, locale: who.locale });
  await services.changed(who.userId);
}

export async function discardPhoto(services: Services, userId: string, id: string): Promise<void> {
  if (!(await services.photos.remove(userId, id))) {
    throw new FoodError("FOOD_NOT_FOUND", "no photo with this id");
  }
  await services.changed(userId);
}

/** the meal the owner checked, which may differ from what the model saw */
export async function acceptPhoto(
  services: Services,
  who: OwnerContext,
  id: string,
  meal: MealFields,
): Promise<void> {
  const photo = await mustPhoto(services, who.userId, id);
  if (photo.status !== "ready") throw new FoodError("FOOD_BUSY", "not read yet");
  await services.atomically(async (stores) => {
    // the row goes first, so two saves of one window write it once
    if (!(await stores.photos.remove(who.userId, id))) {
      throw new FoodError("FOOD_NOT_FOUND", "already saved");
    }
    await writeMeal(services, stores, who, meal, "photo");
  });
  await services.changed(who.userId);
}
