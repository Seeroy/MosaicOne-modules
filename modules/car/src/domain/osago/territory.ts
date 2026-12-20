import { TERRITORIES } from "./territory-data.ts";

// the territory coefficient by a town or a region written freely

export interface Territory {
  label: string;
  kt: number;
}

const normalize = (value: string): string =>
  value
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/(^|\s)(г|город|пгт|пос|с)\.?\s+/g, "$1")
    .replace(/[^a-zа-я0-9-]+/g, " ")
    .trim();

// whole words only, so that one town is not found inside the name of a region
const containsWords = (text: string, phrase: string): boolean =>
  phrase.length > 0 && ` ${text} `.includes(` ${phrase} `);

// "Республика Саха (Якутия)" is called either way
const namesRegion = (text: string, region: string): boolean =>
  region.split(/[()]/).some((name) => containsWords(text, normalize(name)));

const isOther = (names: string): boolean => names.toLowerCase().startsWith("прочие");

export function findTerritory(query: string): Territory[] {
  const text = normalize(query);
  if (text.length < 3) return [];
  const matches: Territory[] = [];
  for (const region of TERRITORIES) {
    if (region.kt !== null) {
      if (namesRegion(text, region.region)) {
        matches.push({ label: region.region, kt: region.kt });
      }
      continue;
    }
    for (const place of region.places) {
      if (isOther(place.names)) continue;
      const town = place.names.split(",").find((name) => containsWords(text, normalize(name)));
      if (town) matches.push({ label: `${region.region}, ${town.trim()}`, kt: place.kt });
    }
  }
  if (matches.length > 0) return matches;
  // only a region was named: its other towns and villages
  for (const region of TERRITORIES) {
    if (!namesRegion(text, region.region)) continue;
    const other = region.places.find((place) => isOther(place.names));
    if (other) matches.push({ label: `${region.region}, прочие населённые пункты`, kt: other.kt });
  }
  return matches;
}
