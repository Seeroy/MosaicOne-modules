import type { JsonObject } from "@mosaic/sdk";
import { z } from "zod";

/** the payload of a draft without its empty fields */
export const jsonOf = (value: unknown): JsonObject =>
  z.record(z.string(), z.json()).parse(JSON.parse(JSON.stringify(value)));
