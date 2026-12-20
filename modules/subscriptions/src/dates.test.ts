import { expect, test } from "bun:test";
import { advance, dueOn, monthlyCost, nextRenewal, progressOf, remainingBalance } from "./dates.ts";

test("the 31st returns after a short renewal month", () => {
  const february = nextRenewal("2027-01-31", 1, 31);
  expect(february).toBe("2027-02-28");
  expect(nextRenewal(february, 1, 31)).toBe("2027-03-31");
});

test("a daily balance covers only whole days, including across a month boundary", () => {
  expect(dueOn({ next_on: "2027-01-31", trial_until: null, amount: 100, balance: 250 })).toBe(
    "2027-02-02",
  );
  expect(remainingBalance(100, 250, "2027-01-31", "2027-02-01")).toBe(150);
  expect(remainingBalance(100, 250, "2027-01-31", "2027-02-04")).toBe(0);
});

const monthly = {
  trial_until: null,
  next_on: "2027-01-31",
  amount: 1200,
  balance: null,
  interval_months: 1,
  anchor_day: 31,
};

test("several periods keep the day of the month", () => {
  expect(advance(monthly, 1)).toBe("2027-02-28");
  expect(advance(monthly, 3)).toBe("2027-04-30");
  expect(advance(monthly, 0)).toBe("2027-01-31");
});

test("a trial hands its day to the first charge", () => {
  const trial = { ...monthly, trial_until: "2027-01-10", next_on: "2027-01-10", anchor_day: 10 };
  expect(advance(trial, 1)).toBe("2027-02-10");
});

test("the price of a month for every kind of period", () => {
  expect(monthlyCost({ amount: 1200, interval_months: 12 })).toBe(100);
  expect(monthlyCost({ amount: 100, interval_months: 0 })).toBe(0);
  expect(monthlyCost({ amount: 100, interval_months: -1 })).toBe(3043.75);
});

test("progress runs from the last charge to the next one", () => {
  expect(progressOf({ ...monthly, next_on: "2027-03-01", anchor_day: 1 }, "2027-02-01")).toBe(0);
  expect(progressOf({ ...monthly, next_on: "2027-03-01", anchor_day: 1 }, "2027-04-01")).toBe(1);
  const half = progressOf({ ...monthly, next_on: "2027-03-01", anchor_day: 1 }, "2027-02-15");
  expect(half).toBeGreaterThan(0.4);
  expect(half).toBeLessThan(0.6);
});
