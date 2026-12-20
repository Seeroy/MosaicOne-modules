import { dictionaryOf, type Translate, translatorOf } from "@mosaic/sdk";
import en from "../../locales/en.json";
import ru from "../../locales/ru.json";
import { fromMinor, fromMl } from "../shared/units.ts";

const RU = translatorOf(dictionaryOf(ru));
const EN = translatorOf(dictionaryOf(en));

/** the same words the screens and the views use, for what the backend says itself */
export const wordsOf = (locale: string): Translate => (locale === "en" ? EN : RU);

const tag = (locale: string): string => (locale === "en" ? "en-GB" : "ru-RU");

export const numberText = (value: number, locale: string, digits = 0): string =>
  new Intl.NumberFormat(tag(locale), { maximumFractionDigits: digits }).format(value);

export const moneyText = (minor: number, currency: string, locale: string): string =>
  new Intl.NumberFormat(tag(locale), {
    style: "currency",
    currency,
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(fromMinor(minor));

export const kmText = (km: number, locale: string): string =>
  wordsOf(locale)("units.km", { n: numberText(km, locale) });

export const litersText = (ml: number, locale: string): string =>
  wordsOf(locale)("units.liters", { n: numberText(fromMl(ml), locale, 2) });
