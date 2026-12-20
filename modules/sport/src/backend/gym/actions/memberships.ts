import type { OwnerContext } from "@mosaic/sdk";
import type { Membership } from "../../../domain/gym/model.ts";
import { SportError } from "../../errors.ts";
import type { MembershipInput } from "../../../shared/gym/input.ts";
import type { Services } from "../../services.ts";
import type { MembershipRecord } from "../../stores/membership-store.ts";
import { gymWordsOf } from "../words.ts";
import { mustHeld, todayOf } from "./held.ts";
import { forgetNotices, settle } from "./notices.ts";

export interface Saved {
  id: string;
  /** null for a new membership */
  before: MembershipRecord | null;
}

export const recordOf = ({ id: _id, freezes: _freezes, ...record }: Membership): MembershipRecord =>
  record;

const badTerm = (detail: string): SportError => new SportError("SPORT_BAD_TERM", detail);

/** what the owner told laid over what there was; what they left out stays */
function recordFrom(
  before: MembershipRecord | null,
  fields: Omit<MembershipInput, "id">,
  charged: number,
  today: string,
  locale: string,
): MembershipRecord {
  const kind = fields.kind ?? (fields.visits ? "visits" : (before?.kind ?? "unlimited"));
  const visitsTotal = kind === "visits" ? (fields.visits ?? before?.visitsTotal ?? null) : null;
  const record: MembershipRecord = {
    club: fields.club ?? before?.club ?? gymWordsOf(locale).club,
    kind,
    visitsTotal,
    usedBefore: fields.usedBefore ?? before?.usedBefore ?? 0,
    startsOn: fields.startsOn ?? before?.startsOn ?? today,
    endsOn: fields.endsOn === undefined ? (before?.endsOn ?? null) : fields.endsOn,
    note: fields.note ?? before?.note ?? "",
  };
  if (kind === "visits" && visitsTotal === null) throw badTerm("say how many visits it holds");
  if (kind === "unlimited" && record.endsOn === null) throw badTerm("unlimited needs endsOn");
  if (record.endsOn !== null && record.endsOn < record.startsOn) {
    throw badTerm("endsOn is before startsOn");
  }
  if (visitsTotal !== null && record.usedBefore + charged > visitsTotal) {
    throw badTerm(`${record.usedBefore + charged} visits are already used`);
  }
  return record;
}

export async function saveMembership(
  services: Services,
  who: OwnerContext,
  input: MembershipInput,
): Promise<Saved> {
  const { id, ...fields } = input;
  const held = id ? await mustHeld(services, who, id) : null;
  const before = held ? recordOf(held.membership) : null;
  const charged = held ? held.state.used - held.membership.usedBefore : 0;
  const record = recordFrom(before, fields, charged, todayOf(services, who), who.locale);
  let saved = id;
  if (saved) await services.memberships.update(who.userId, saved, record);
  else saved = await services.memberships.insert(who.userId, record);
  await settle(services, who);
  return { id: saved, before };
}

export async function removeMembership(
  services: Services,
  who: OwnerContext,
  id: string,
): Promise<boolean> {
  await forgetNotices(services, who, id);
  const removed = await services.memberships.remove(who.userId, id);
  await settle(services, who);
  return removed;
}

export async function undoSave(services: Services, who: OwnerContext, done: Saved): Promise<void> {
  if (!done.before) {
    await removeMembership(services, who, done.id);
    return;
  }
  await services.memberships.update(who.userId, done.id, done.before);
  await settle(services, who);
}
