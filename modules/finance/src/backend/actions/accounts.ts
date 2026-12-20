import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { nameOf } from "../../domain/categories.ts";
import type { Account } from "../../domain/model.ts";
import { convert, type Rates } from "../../domain/rates.ts";
import { plain } from "../../domain/text.ts";
import type { AccountView, Book } from "../../shared/contract.ts";
import type { Currency } from "../../shared/currencies.ts";
import { FinanceError } from "../../domain/errors.ts";
import type { SaveAccountInput } from "../../shared/input.ts";
import { MAX_ACCOUNTS } from "../../shared/limits.ts";
import { minorOfAmount } from "../../shared/money.ts";
import type { Services } from "../services.ts";
import { baseCurrency } from "../settings.ts";
import type { AccountFields } from "../stores/account-store.ts";
import { accountNamed, openBook } from "./book.ts";
import { ratesFor } from "./rates.ts";

export interface Balances {
  base: Currency;
  accounts: AccountView[];
  total: number;
  noRate: Currency[];
  rates: Rates | null;
}

export async function balances(services: Services, userId: string): Promise<Balances> {
  const [book, movements, base] = await Promise.all([
    openBook(services, userId),
    services.accounts.movements(userId),
    baseCurrency(services),
  ]);
  const rates = await ratesFor(
    services,
    userId,
    base,
    new Set([base, ...book.accounts.map((item) => item.currency)]),
  );
  const accounts = book.accounts.map(({ opening, ...account }): AccountView => {
    const moved = movements.get(account.id);
    const balance = opening + (moved?.change ?? 0);
    return {
      ...account,
      opening,
      balance,
      inBase: convert(balance, account.currency, base, rates),
      operations: moved?.operations ?? 0,
    };
  });
  const open = accounts.filter((item) => !item.archived);
  return {
    base,
    accounts,
    total: open.reduce((sum, item) => sum + (item.inBase ?? 0), 0),
    noRate: [...new Set(open.filter((i) => i.inBase === null).map((item) => item.currency))],
    rates,
  };
}

/** everything the forms of the screens choose from */
export async function bookScreen(services: Services, who: OwnerContext): Promise<Book> {
  const { rates, ...held } = await balances(services, who.userId);
  const book = await openBook(services, who.userId);
  return {
    ...held,
    today: todayIn(who.timeZone, services.now()),
    ratesDay: rates?.day ?? null,
    categories: book.categories.map(({ id, kind, icon, archived, ...rest }) => ({
      id,
      kind,
      icon,
      archived,
      name: nameOf(rest, who.locale),
    })),
    rules: book.rules,
  };
}

export interface AccountSaved {
  id: string;
  before: Account | null;
  /** the default account before the call, when the call moved it */
  wasDefault: string | null;
}

export async function planAccount(
  services: Services,
  who: OwnerContext,
  input: SaveAccountInput,
): Promise<{ fields: AccountFields; before: Account | null; usual: Account | undefined }> {
  const book = await openBook(services, who.userId);
  const before = input.id === undefined ? null : accountNamed(book, input.id);
  const name = input.name ?? before?.name;
  if (!name) throw new FinanceError("FINANCE_UNKNOWN_ACCOUNT", "a new account needs a name");
  const taken = book.accounts.some(
    (item) => item.id !== before?.id && plain(item.name) === plain(name),
  );
  if (taken) throw new FinanceError("FINANCE_NAME_TAKEN", `there is already "${name}"`);
  if (!before && book.accounts.length >= MAX_ACCOUNTS) {
    throw new FinanceError("FINANCE_LIMIT_REACHED", "too many accounts");
  }
  const currency = input.currency ?? before?.currency ?? (await baseCurrency(services));
  if (before && currency !== before.currency) {
    // the sums of its operations are in the old currency
    const used = (await services.accounts.movements(who.userId)).has(before.id);
    if (used) {
      throw new FinanceError("FINANCE_ACCOUNT_IN_USE", "its currency cannot change any more");
    }
  }
  const opening =
    input.openingBalance === undefined
      ? (before?.opening ?? 0)
      : minorOfAmount(input.openingBalance, currency);
  if (opening === null) throw new FinanceError("FINANCE_BAD_AMOUNT", `too fine for ${currency}`);
  const archived = input.archived ?? before?.archived ?? false;
  const usual = book.accounts.find((item) => item.isDefault);
  const first = book.accounts.length === 0;
  return {
    before,
    usual,
    fields: {
      name,
      currency,
      opening,
      archived,
      kind: input.kind ?? before?.kind ?? "card",
      isDefault: !archived && (input.isDefault ?? before?.isDefault ?? first),
    },
  };
}

export async function saveAccount(
  services: Services,
  who: OwnerContext,
  input: SaveAccountInput,
): Promise<AccountSaved> {
  const { fields, before, usual } = await planAccount(services, who, input);
  const wasDefault = fields.isDefault && usual && usual.id !== before?.id ? usual.id : null;
  const id = await services.atomic(async (stores) => {
    if (!before) return (await stores.accounts.insert(who.userId, fields)).id;
    await stores.accounts.update(who.userId, before.id, fields);
    return before.id;
  });
  return { id, before, wasDefault };
}

export async function undoSaveAccount(
  services: Services,
  userId: string,
  { id, before, wasDefault }: AccountSaved,
): Promise<void> {
  await services.atomic(async (stores) => {
    if (before) {
      const { id: _, ...fields } = before;
      await stores.accounts.update(userId, id, fields);
    } else if (!(await stores.accounts.movements(userId)).has(id)) {
      await stores.accounts.remove(userId, id);
    }
    if (wasDefault) await stores.accounts.setDefault(userId, wasDefault);
  });
}

export async function removableAccount(
  services: Services,
  userId: string,
  id: string,
): Promise<Account> {
  const account = accountNamed(await openBook(services, userId), id);
  if ((await services.accounts.movements(userId)).has(account.id)) {
    throw new FinanceError(
      "FINANCE_ACCOUNT_IN_USE",
      "it has operations: archive it with finance.save_account instead",
    );
  }
  return account;
}
