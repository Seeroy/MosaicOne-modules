import type { Found } from "../shared/contract.ts";
import { tokensOf } from "./words-match.ts";

export interface BasicFood {
  ru: string;
  en: string;
  /** each phrase is word beginnings, one of which has to cover the whole name */
  match: readonly string[];
  /** kcal, protein, fat, carbs in 100 g */
  per100: readonly [number, number, number, number];
  /** the weight of one piece, for things counted */
  piece?: number;
  /** what is taken when neither weight nor count is told */
  portion: number;
}

// rounded public reference figures of plain foods, every use of them is marked as an estimate
const BASIC_FOODS: readonly BasicFood[] = [
  {
    ru: "Овсяные хлопья",
    en: "Rolled oats",
    match: ["овсянк", "геркулес", "овсян хлопь", "oats", "rolled oat"],
    per100: [366, 12.3, 6.2, 61.8],
    portion: 50,
  },
  {
    ru: "Овсяная каша на воде",
    en: "Oat porridge",
    match: ["овсян каш", "porridg", "oatmeal"],
    per100: [88, 3, 1.7, 15],
    portion: 250,
  },
  {
    ru: "Гречка варёная",
    en: "Buckwheat, cooked",
    match: ["гречк", "гречнев каш", "buckwheat"],
    per100: [110, 4.2, 1.1, 21.3],
    portion: 200,
  },
  {
    ru: "Рис варёный",
    en: "Rice, cooked",
    match: ["рис", "rice"],
    per100: [130, 2.7, 0.3, 28.2],
    portion: 180,
  },
  {
    ru: "Макароны варёные",
    en: "Pasta, cooked",
    match: ["макарон", "паст", "спагетт", "pasta", "spaghetti"],
    per100: [158, 5.8, 0.9, 30.9],
    portion: 200,
  },
  {
    ru: "Картофель варёный",
    en: "Potatoes, boiled",
    match: ["картоф", "картошк", "potato"],
    per100: [82, 2, 0.4, 16.7],
    piece: 120,
    portion: 200,
  },
  {
    ru: "Картофельное пюре",
    en: "Mashed potatoes",
    match: ["пюре", "картофельн пюре", "mashed potato"],
    per100: [106, 2.5, 4.2, 14.7],
    portion: 200,
  },
  {
    ru: "Хлеб пшеничный",
    en: "White bread",
    match: ["хлеб", "белый хлеб", "бел хлеб", "bread"],
    per100: [265, 9, 3.2, 49],
    piece: 30,
    portion: 30,
  },
  {
    ru: "Хлеб ржаной",
    en: "Rye bread",
    match: ["черн хлеб", "ржан хлеб", "rye bread"],
    per100: [210, 6.6, 1.2, 41],
    piece: 30,
    portion: 30,
  },
  {
    ru: "Куриная грудка",
    en: "Chicken breast",
    match: ["курин грудк", "куриц", "курин филе", "chicken", "chicken breast"],
    per100: [165, 31, 3.6, 0],
    portion: 150,
  },
  {
    ru: "Индейка, филе",
    en: "Turkey fillet",
    match: ["индейк", "филе индейк", "turkey"],
    per100: [135, 29, 1.7, 0],
    portion: 150,
  },
  {
    ru: "Говядина тушёная",
    en: "Beef, stewed",
    match: ["говядин", "beef"],
    per100: [220, 26, 13, 0],
    portion: 150,
  },
  {
    ru: "Свинина жареная",
    en: "Pork, fried",
    match: ["свинин", "pork"],
    per100: [290, 24, 21, 0],
    portion: 150,
  },
  {
    ru: "Котлета мясная",
    en: "Meat patty",
    match: ["котлет", "cutlet", "patty"],
    per100: [240, 15, 16, 9],
    piece: 90,
    portion: 90,
  },
  {
    ru: "Лосось",
    en: "Salmon",
    match: ["лосос", "семг", "salmon"],
    per100: [208, 20, 13, 0],
    portion: 120,
  },
  { ru: "Треска", en: "Cod", match: ["треск", "cod"], per100: [105, 23, 0.9, 0], portion: 150 },
  {
    ru: "Тунец консервированный",
    en: "Tuna, canned",
    match: ["тунец", "тунц", "tuna"],
    per100: [116, 25.5, 0.8, 0],
    portion: 100,
  },
  {
    ru: "Яйцо куриное",
    en: "Egg",
    match: ["яйц", "яиц", "egg"],
    per100: [155, 12.6, 10.6, 1.1],
    piece: 55,
    portion: 55,
  },
  {
    ru: "Омлет",
    en: "Omelette",
    match: ["омлет", "omelet"],
    per100: [154, 10.6, 11.7, 1.5],
    portion: 150,
  },
  {
    ru: "Молоко 2,5%",
    en: "Milk 2.5%",
    match: ["молок", "milk"],
    per100: [52, 2.9, 2.5, 4.7],
    portion: 250,
  },
  {
    ru: "Кефир 2,5%",
    en: "Kefir 2.5%",
    match: ["кефир", "kefir"],
    per100: [53, 2.9, 2.5, 4],
    portion: 250,
  },
  {
    ru: "Творог 5%",
    en: "Cottage cheese 5%",
    match: ["творог", "cottage chees", "curd"],
    per100: [121, 17, 5, 1.8],
    portion: 180,
  },
  {
    ru: "Йогурт натуральный",
    en: "Plain yogurt",
    match: ["йогурт", "yogurt", "yoghurt"],
    per100: [66, 5, 3.2, 3.5],
    portion: 150,
  },
  {
    ru: "Греческий йогурт",
    en: "Greek yogurt",
    match: ["греческ йогурт", "greek yogurt"],
    per100: [97, 9, 5, 3.9],
    portion: 150,
  },
  {
    ru: "Сыр твёрдый",
    en: "Hard cheese",
    match: ["сыр", "chees"],
    per100: [356, 25, 27, 2],
    portion: 30,
  },
  {
    ru: "Масло сливочное",
    en: "Butter",
    match: ["сливочн масл", "масл сливочн", "butter"],
    per100: [748, 0.5, 82.5, 0.8],
    portion: 10,
  },
  {
    ru: "Масло растительное",
    en: "Vegetable oil",
    match: ["оливков масл", "растительн масл", "подсолнечн масл", "olive oil", "oil"],
    per100: [899, 0, 99.9, 0],
    portion: 10,
  },
  {
    ru: "Сметана 15%",
    en: "Sour cream 15%",
    match: ["сметан", "sour cream"],
    per100: [158, 2.6, 15, 3],
    portion: 30,
  },
  {
    ru: "Банан",
    en: "Banana",
    match: ["банан", "banana"],
    per100: [89, 1.1, 0.3, 22.8],
    piece: 120,
    portion: 120,
  },
  {
    ru: "Яблоко",
    en: "Apple",
    match: ["яблок", "apple"],
    per100: [52, 0.3, 0.2, 13.8],
    piece: 180,
    portion: 180,
  },
  {
    ru: "Апельсин",
    en: "Orange",
    match: ["апельсин", "orange"],
    per100: [47, 0.9, 0.1, 11.8],
    piece: 150,
    portion: 150,
  },
  {
    ru: "Мандарин",
    en: "Tangerine",
    match: ["мандарин", "tangerine"],
    per100: [53, 0.8, 0.3, 13.3],
    piece: 80,
    portion: 80,
  },
  {
    ru: "Огурец",
    en: "Cucumber",
    match: ["огурец", "огурц", "cucumber"],
    per100: [15, 0.7, 0.1, 3.6],
    piece: 100,
    portion: 100,
  },
  {
    ru: "Помидор",
    en: "Tomato",
    match: ["помидор", "томат", "tomato"],
    per100: [18, 0.9, 0.2, 3.9],
    piece: 120,
    portion: 120,
  },
  {
    ru: "Салат овощной с маслом",
    en: "Vegetable salad with oil",
    match: ["овощн салат", "салат овощн", "vegetable salad"],
    per100: [90, 1.2, 7, 5],
    portion: 200,
  },
  {
    ru: "Борщ",
    en: "Borscht",
    match: ["борщ", "borscht"],
    per100: [57, 2.5, 2.8, 5.5],
    portion: 300,
  },
  {
    ru: "Суп куриный",
    en: "Chicken soup",
    match: ["курин суп", "chicken soup"],
    per100: [45, 3.5, 1.7, 3.8],
    portion: 300,
  },
  {
    ru: "Орехи грецкие",
    en: "Walnuts",
    match: ["грецк орех", "орех", "walnut", "nuts"],
    per100: [654, 15.2, 65.2, 13.7],
    portion: 30,
  },
  {
    ru: "Миндаль",
    en: "Almonds",
    match: ["миндал", "almond"],
    per100: [579, 21.2, 49.9, 21.6],
    portion: 30,
  },
  { ru: "Мёд", en: "Honey", match: ["мед", "honey"], per100: [304, 0.3, 0, 82.4], portion: 15 },
  {
    ru: "Сахар",
    en: "Sugar",
    match: ["сахар", "sugar"],
    per100: [398, 0, 0, 99.7],
    piece: 5,
    portion: 5,
  },
  {
    ru: "Шоколад молочный",
    en: "Milk chocolate",
    match: ["шоколад", "молочн шоколад", "chocolat"],
    per100: [535, 7.6, 29.7, 59.4],
    portion: 30,
  },
  {
    ru: "Кофе без молока",
    en: "Black coffee",
    match: ["кофе", "черн кофе", "coffee"],
    per100: [2, 0.1, 0, 0.3],
    portion: 200,
  },
  {
    ru: "Капучино",
    en: "Cappuccino",
    match: ["капучино", "cappuccino"],
    per100: [45, 2.4, 2.3, 3.6],
    portion: 250,
  },
  {
    ru: "Чай без сахара",
    en: "Tea, no sugar",
    match: ["чай", "чая", "чаю", "tea"],
    per100: [1, 0, 0, 0.2],
    portion: 250,
  },
  {
    ru: "Сок апельсиновый",
    en: "Orange juice",
    match: ["апельсинов сок", "сок", "orange juice", "juice"],
    per100: [45, 0.7, 0.2, 10.4],
    portion: 250,
  },
];

// words that say how a thing was made or counted and not what it is
const FILLERS =
  /^(\d+%?$|вар|отварн|свеж|спел|домашн|обычн|порц|штук|шт$|куриное$|cooked|boiled|fresh|a$|an$|of$|the$)/;
// what may follow the beginning of a word for it to stay the same word: "сыр" is not "сырок"
const ENDING =
  /^(|а|я|у|ю|ы|и|е|о|ь|ой|ей|ом|ем|ам|ами|ах|ях|ов|ев|ель|еля|ый|ий|ая|яя|ое|ее|ые|ие|ую|юю|ого|его|ым|им|ых|их|s|es|ies|y|e)$/;

const covers = (phrase: string, tokens: readonly string[]): boolean => {
  const stems = tokensOf(phrase);
  if (stems.length !== tokens.length) return false;
  const rest = [...tokens];
  return stems.every((stem) => {
    const at = rest.findIndex(
      (token) => token.startsWith(stem) && ENDING.test(token.slice(stem.length)),
    );
    if (at < 0) return false;
    rest.splice(at, 1);
    return true;
  });
};

/** the plain food a name means, only when every word of the name is accounted for */
export function basicFood(name: string): BasicFood | null {
  const all = tokensOf(name);
  const plain = all.filter((token) => !FILLERS.test(token));
  for (const tokens of [all, plain]) {
    const found = BASIC_FOODS.find((food) => food.match.some((phrase) => covers(phrase, tokens)));
    if (found) return found;
  }
  return null;
}

export const foundOfBasic = (food: BasicFood, locale: string): Found => {
  const [kcal, protein, fat, carbs] = food.per100;
  return {
    barcode: null,
    name: locale === "en" ? food.en : food.ru,
    brand: "",
    kcal,
    protein,
    fat,
    carbs,
    portionGrams: food.piece ?? food.portion,
  };
};

/** the plain foods whose name in either language holds what is typed */
export function basicMatching(query: string): BasicFood[] {
  const words = tokensOf(query);
  if (words.length === 0) return [];
  return BASIC_FOODS.filter((food) => {
    const names = tokensOf(`${food.ru} ${food.en} ${food.match.join(" ")}`);
    return words.every((word) => names.some((name) => name.startsWith(word)));
  });
}
