import { dictionaryOf, type Translate, translatorOf } from "@mosaic/sdk";
import en from "../../locales/en.json";
import ru from "../../locales/ru.json";

const RU = translatorOf(dictionaryOf(ru));
const EN = translatorOf(dictionaryOf(en));

/** the strings of the screens, for what the backend writes itself: the brief, commands, previews */
export const wordsOf = (locale: string): Translate => (locale === "en" ? EN : RU);
