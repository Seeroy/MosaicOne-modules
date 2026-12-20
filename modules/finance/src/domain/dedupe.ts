import type { RowState } from "../shared/contract.ts";
import type { Operation } from "./model.ts";
import { plain } from "./text.ts";

export interface Moving {
  date: string;
  time: string | null;
  /** minor units as the account sees them, negative for money that left it */
  change: number;
  description: string;
}

/** the key a line is known by, with its number among lines that say exactly the same */
export function keysOf(rows: readonly Moving[]): string[] {
  const seen = new Map<string, number>();
  return rows.map((row) => {
    const said = `${row.date}|${row.time ?? ""}|${row.change}|${plain(row.description)}`;
    const number = (seen.get(said) ?? 0) + 1;
    seen.set(said, number);
    return `${said}#${number}`;
  });
}

/** what an operation did to an account */
function changeOf(operation: Operation, accountId: string): number {
  if (operation.toAccountId === accountId) return operation.toAmount ?? 0;
  if (operation.accountId !== accountId) return 0;
  return operation.kind === "income" ? operation.amount : -operation.amount;
}

/** `same` was read from an earlier file, `likely` has an operation of that day and sum */
export function statesOf(
  rows: readonly Moving[],
  existing: readonly Operation[],
  accountId: string,
): Array<Exclude<RowState, "foreign">> {
  const free = new Set(existing);
  const take = (matches: (operation: Operation) => boolean): boolean => {
    for (const operation of free) {
      if (!matches(operation)) continue;
      free.delete(operation);
      return true;
    }
    return false;
  };
  const keys = keysOf(rows);
  // the sure matches go first, so that a guess never takes the operation of another line
  const same = keys.map((key) =>
    take((operation) => operation.accountId === accountId && operation.importKey === key),
  );
  return rows.map((row, index) => {
    if (same[index]) return "same";
    const likely = take(
      (operation) => operation.date === row.date && changeOf(operation, accountId) === row.change,
    );
    return likely ? "likely" : "new";
  });
}
