import type { Segment } from "./consumption.ts";

// the place of a fill is free text, so a chain of stations is told by its name

// \b of JavaScript does not see Cyrillic, so words are bounded by Unicode classes
const word = (source: string): RegExp =>
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})(?![\\p{L}\\p{N}])`, "iu");

const BRANDS: ReadonlyArray<readonly [name: string, pattern: RegExp]> = [
  ["Лукойл", /лукойл|lukoil/i],
  ["Роснефть", /роснефт|rosneft/i],
  ["Газпромнефть", /газпром|gazprom|g-drive/i],
  ["Татнефть", /татнефт|tatneft/i],
  ["Башнефть", /башнефт|bashneft/i],
  ["Сургутнефтегаз", /сургутнефтегаз|surgutneftegas/i],
  ["Shell", word("shell|шелл")],
  ["Teboil", word("teboil|тебойл")],
  ["Neste", word("neste|несте")],
  ["BP", word("bp|бп")],
  ["ТНК", word("тнк|tnk")],
  ["ННК", word("ннк|nnk")],
  ["Нефтьмагистраль", /нефтьмагистрал/i],
  ["Опти", word("опти|opti")],
  ["ЕКА", word("ека|eka")],
];

const STATION = word("азс|агзс|агнкс|azs");
const NOISE = /(?<![\p{L}\p{N}])(?:азс|агзс|агнкс|azs)(?![\p{L}\p{N}])|№\s*\d+|\d+|["«»()]/giu;
const MAX_NAME = 30;

/** the chain, or null when the place does not say that it is a filling station */
export function stationBrand(place: string | null | undefined): string | null {
  if (!place) return null;
  for (const [name, pattern] of BRANDS) if (pattern.test(place)) return name;
  // an unknown chain counts only when it calls itself a station, otherwise it may be an address
  if (!STATION.test(place)) return null;
  const name = (place.split(/[,;]/)[0] ?? "")
    .replace(NOISE, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s.:-]+|[\s.:-]+$/g, "");
  if (!name || name.length > MAX_NAME) return null;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export interface StationFill {
  id: string;
  at: Date;
  place: string | null;
  cost: number | null;
  volumeMl: number;
}

export interface StationStats {
  /** null stands for the places no chain is told by */
  name: string | null;
  fills: number;
  volumeMl: number;
  /** minor units, over the fills that have a sum */
  pricePerLiter: number | null;
  litersPer100: number | null;
}

export interface Range {
  from?: Date | undefined;
  to?: Date | undefined;
}

export const inRange = (at: Date, { from, to }: Range): boolean =>
  (!from || at >= from) && (!to || at < to);

interface Group {
  fills: number;
  volumeMl: number;
  pricedMl: number;
  cost: number;
  km: number;
  burnedMl: number;
}

const emptyGroup = (): Group => ({
  fills: 0,
  volumeMl: 0,
  pricedMl: 0,
  cost: 0,
  km: 0,
  burnedMl: 0,
});

/** a segment belongs to a chain only when all the fuel burnt on it came from that chain */
export function compareStations(
  fills: readonly StationFill[],
  segments: readonly Segment[],
  range: Range,
): StationStats[] {
  const brandOf = new Map(fills.map((fill) => [fill.id, stationBrand(fill.place)]));
  const groups = new Map<string | null, Group>();

  for (const fill of fills) {
    if (!inRange(fill.at, range)) continue;
    const name = brandOf.get(fill.id) ?? null;
    const group = groups.get(name) ?? emptyGroup();
    groups.set(name, group);
    group.fills += 1;
    group.volumeMl += fill.volumeMl;
    if (fill.cost !== null && fill.volumeMl > 0) {
      group.pricedMl += fill.volumeMl;
      group.cost += fill.cost;
    }
  }

  for (const segment of segments) {
    if (!inRange(segment.endedAt, range)) continue;
    const burned = [segment.fromId, ...segment.fillIds.slice(0, -1)].map(
      (id) => brandOf.get(id) ?? null,
    );
    const brand = burned[0];
    if (!brand || burned.some((item) => item !== brand)) continue;
    const group = groups.get(brand);
    if (!group) continue;
    group.km += segment.distanceKm;
    group.burnedMl += segment.volumeMl;
  }

  return [...groups.entries()]
    .map(([name, group]) => ({
      name,
      fills: group.fills,
      volumeMl: group.volumeMl,
      pricePerLiter: group.pricedMl > 0 ? Math.round(group.cost / (group.pricedMl / 1000)) : null,
      litersPer100: group.km > 0 ? (group.burnedMl / 1000 / group.km) * 100 : null,
    }))
    .toSorted((a, b) => Number(a.name === null) - Number(b.name === null) || b.fills - a.fills);
}
