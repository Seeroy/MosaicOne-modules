import type { Book } from "../../shared/contract.ts";
import type { Currency } from "../../shared/currencies.ts";
import { blankForm, type Form, formOfDraft, formOfSaved } from "./operation-draft.ts";
import type { Origin } from "./OperationDialog.tsx";

/** what the form opens with, and the currency it counts in while no account is chosen */
export function formOfOrigin(from: Origin, book: Book): { form: Form; currency: Currency } {
  const open = book.accounts.filter((account) => !account.archived);
  const usual = open.find((account) => account.isDefault) ?? open[0];
  const currency = usual?.currency ?? book.base;
  switch (from.kind) {
    case "saved":
      return { form: formOfSaved(from.operation), currency: from.operation.currency };
    case "draft":
      return {
        form: formOfDraft(from.draft, from.draft.accountId ?? ""),
        currency: from.draft.currency ?? currency,
      };
    case "new": {
      const form = blankForm(book.today, usual?.id ?? "");
      return { form: from.as ? { ...form, kind: from.as } : form, currency };
    }
    default:
      return from satisfies never;
  }
}
