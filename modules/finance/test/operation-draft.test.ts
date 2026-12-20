import { expect, test } from "bun:test";
import { blankForm, changeCall, type Form } from "../src/frontend/operations/operation-draft.ts";

const before: Form = {
  ...blankForm("2026-12-03", "card"),
  kind: "transfer",
  amount: "800",
  toAccountId: "dollar",
  toAmount: "10",
};
const CROSS = { from: "RUB", to: "USD" } as const;

test("a transfer between currencies names the arrived sum with any change of the sums", () => {
  expect(changeCall("1", before, { ...before, amount: "900" }, CROSS).input).toEqual({
    id: "1",
    amount: 900,
    toAmount: 10,
  });
  expect(changeCall("1", before, { ...before, toAccountId: "other" }, CROSS).input).toEqual({
    id: "1",
    toAccount: "other",
    toAmount: 10,
  });
});

test("a change of the note leaves the sums alone", () => {
  const { input } = changeCall("1", before, { ...before, note: "Acme" }, CROSS);
  expect(input).toEqual({ id: "1", note: "Acme" });
});
