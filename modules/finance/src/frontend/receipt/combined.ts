import type { ReceiptRead } from "../../shared/contract.ts";

/** the code is exact about the sum and the day, the model only adds what the code does not hold */
export const combined = (coded: ReceiptRead, seen: ReceiptRead): ReceiptRead => ({
  ...coded,
  draft: {
    ...coded.draft,
    merchant: seen.draft.merchant,
    note: seen.draft.note,
    categoryId: seen.draft.categoryId,
  },
});
