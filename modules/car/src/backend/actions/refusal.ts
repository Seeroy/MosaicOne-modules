import { z } from "zod";
import { CarError } from "../errors.ts";

// what the host answers without the owner's yes
const Refusal = z.looseObject({
  refusal: z.looseObject({ code: z.literal("MODULE_GRANT_REQUIRED") }),
});

export const refusedFiles = (error: unknown): never => {
  if (!Refusal.safeParse(error).success) throw error;
  throw new CarError("CAR_FILES_NOT_ALLOWED", "the owner has not allowed the module to keep files");
};
