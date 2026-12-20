import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import {
  CategoryFieldsSchema,
  Id,
  LimitFieldsSchema,
  RuleFieldsSchema,
} from "../../shared/input.ts";
import { removeCategory, removeRule, saveCategory, saveRule } from "../actions/book.ts";
import { removeLimit, saveLimit } from "../actions/limits.ts";
import { rememberOwner } from "../owner.ts";
import { settingsView } from "../overview.ts";
import type { Services } from "../services.ts";
import { route } from "./answer.ts";

const None = z.object({});
const ById = z.object({ id: Id });
const done = { done: true } as const;

export function bookRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/rules", None, (_query, owner) => settingsView(services, owner)),
    route("PUT", "/category", CategoryFieldsSchema, async (fields, owner) => {
      await saveCategory(services, owner, fields);
      return done;
    }),
    route("DELETE", "/category", ById, async ({ id }, owner) => {
      await removeCategory(services, owner.userId, id);
      return done;
    }),
    route("PUT", "/rule", RuleFieldsSchema, async (fields, owner) => {
      await saveRule(services, owner, fields);
      return done;
    }),
    route("DELETE", "/rule", ById, async ({ id }, owner) => {
      await removeRule(services, owner.userId, id);
      return done;
    }),
    route("PUT", "/limit", LimitFieldsSchema, async (fields, owner) => {
      await rememberOwner(services, owner);
      await saveLimit(services, owner, fields);
      return done;
    }),
    route("DELETE", "/limit", ById, async ({ id }, owner) => {
      await removeLimit(services, owner.userId, id);
      return done;
    }),
  ];
}
