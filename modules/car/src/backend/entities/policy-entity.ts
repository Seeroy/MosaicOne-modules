import { defineEntity } from "@mosaic/sdk";
import { PolicyFields } from "../../shared/insurance-input.ts";
import { rememberOwner } from "../actions/owner.ts";
import { planPolicy, writePolicy } from "../actions/policies.ts";
import type { CarDb } from "../db.ts";
import { CHANGED } from "../module.ts";
import type { Services } from "../services.ts";
import { createStores } from "../stores/index.ts";
import { wordsOf } from "../words.ts";
import { cardOf, ENTITY } from "./names.ts";

export const policyEntity = (services: Services) =>
  defineEntity<typeof PolicyFields, CarDb>({
    name: ENTITY.policy,
    title: { ru: "Страховой полис", en: "Insurance policy" },
    schema: PolicyFields,
    card: cardOf("policy"),
    events: { created: CHANGED, updated: CHANGED },
    evaluate: async (ctx, payload) => {
      const { car, before, fields } = await planPolicy(services, ctx, payload);
      if (before) return {};
      const twin = (await services.policies.list(ctx.userId, car.id)).find(
        (policy) => policy.kind === fields.kind && policy.startsOn === fields.startsOn,
      );
      return twin ? { duplicateOf: twin.id, note: wordsOf(ctx.locale)("warnings.samePolicy") } : {};
    },
    commit: async (ctx, payload, tx) => {
      await rememberOwner(services, ctx);
      return writePolicy(createStores(tx), services, ctx, payload);
    },
  });
