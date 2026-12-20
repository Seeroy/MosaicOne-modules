import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { ProductBody } from "../../shared/contract.ts";
import { Barcode, GoalsSchema, Id } from "../../shared/input.ts";
import { MAX_PRODUCTS, MAX_QUERY } from "../../shared/limits.ts";
import { readGoals, writeGoals } from "../actions/goals.ts";
import {
  byBarcode,
  catalogueOf,
  removeProduct,
  saveProduct,
  setFavorite,
} from "../actions/products.ts";
import type { Services } from "../services.ts";
import { searchAllowed } from "../settings.ts";
import { searchOnline } from "../sources/openfood.ts";
import { done, route } from "./answer.ts";

const ById = z.object({ id: Id });
const Query = z.object({ query: z.string().trim().max(MAX_QUERY).default("") });
const Filter = Query.extend({ filter: z.enum(["all", "favorite", "recipe"]).default("all") });

export function productRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/products", Filter, async ({ query, filter }, owner) => ({
      products: await services.products.list(owner.userId, {
        words: query,
        limit: MAX_PRODUCTS,
        ...(filter === "favorite" && { favorite: true }),
        ...(filter === "recipe" && { kind: "recipe" as const }),
      }),
    })),
    route("GET", "/product", ById, async ({ id }, owner) => ({
      product: await services.products.get(owner.userId, id),
    })),
    route("POST", "/product", ProductBody, async ({ id, fields }, owner) => ({
      id: (await saveProduct(services, owner.userId, fields, id)).product.id,
    })),
    route(
      "PUT",
      "/product/favorite",
      z.object({ id: Id, favorite: z.boolean() }),
      async ({ id, favorite }, owner) => {
        await setFavorite(services, owner.userId, id, favorite);
        return done;
      },
    ),
    route("DELETE", "/product", ById, async ({ id }, owner) => {
      await removeProduct(services, owner.userId, id);
      return done;
    }),
    route("GET", "/catalogue", Query, ({ query }, owner) => catalogueOf(services, owner, query)),
    // the only routes that send anything out of the hub: the words or the barcode, on a press
    route("GET", "/online", Query, async ({ query }, owner) => ({
      found: await searchOnline(services, query, owner.locale),
    })),
    route("GET", "/barcode", z.object({ code: Barcode }), ({ code }, owner) =>
      byBarcode(services, owner, code),
    ),
    route("GET", "/goals", z.object({}), async (_query, owner) => ({
      goals: await readGoals(services, owner.userId),
      online: await searchAllowed(services.ctx),
    })),
    route("PUT", "/goals", GoalsSchema, async (goals, owner) => {
      await writeGoals(services, owner.userId, goals);
      return done;
    }),
  ];
}
