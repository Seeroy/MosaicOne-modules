// EAN-13, EAN-8 and UPC-A read from the brightness of a picture, without a library or a service

// widths of the four bars and spaces of each digit, seven modules together
const DIGITS = ["3211", "2221", "2122", "1411", "1132", "1231", "1114", "1312", "1213", "3112"].map(
  (widths) => [...widths].map(Number),
);
const MIRRORED = DIGITS.map((widths) => widths.toReversed());
// which of the six left digits of an EAN-13 are mirrored tells its first digit
const PARITY = [
  "LLLLLL",
  "LLGLGG",
  "LLGGLG",
  "LLGGGL",
  "LGLLGG",
  "LGGLLG",
  "LGGGLL",
  "LGLGLG",
  "LGLGGL",
  "LGGLGL",
];

const TOLERANCE = 1.6;
const MIN_CONTRAST = 40;

/** whether the last digit of a barcode agrees with the rest */
export function validBarcode(code: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return false;
  const digits = [...code].map(Number);
  const check = digits.pop() ?? 0;
  const sum = digits
    .toReversed()
    .reduce((total, digit, index) => total + digit * (index % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

interface Runs {
  widths: number[];
  /** whether the first run is a bar */
  dark: boolean;
}

/** lengths of the dark and light stretches of a line, edges placed between pixels */
function runsOf(line: ArrayLike<number>, threshold: (at: number) => number): Runs {
  const widths: number[] = [];
  let start = 0;
  let dark = (line[0] ?? 255) < threshold(0);
  const first = dark;
  for (let at = 1; at < line.length; at++) {
    const value = line[at] ?? 255;
    const now = value < threshold(at);
    if (now === dark) continue;
    const before = line[at - 1] ?? value;
    const edge = at - 1 + (before === value ? 0.5 : (threshold(at) - before) / (value - before));
    widths.push(edge - start);
    start = edge;
    dark = now;
  }
  widths.push(line.length - start);
  return { widths, dark: first };
}

function digitOf(runs: readonly number[], patterns: readonly number[][]): [number, number] {
  const total = runs.reduce((sum, width) => sum + width, 0);
  let best: [number, number] = [-1, Number.POSITIVE_INFINITY];
  for (const [digit, pattern] of patterns.entries()) {
    const off = pattern.reduce(
      (sum, width, index) => sum + Math.abs(((runs[index] ?? 0) * 7) / total - width),
      0,
    );
    if (off < best[1]) best = [digit, off];
  }
  return best;
}

const guards = (runs: readonly number[], module: number): boolean =>
  runs.every((width) => width > module * 0.35 && width < module * 1.9);

/** the symbol that starts at the run `at`, `half` digits on each side of the middle guard */
function symbolAt(widths: readonly number[], at: number, half: 4 | 6): string | null {
  const count = 3 + half * 4 + 5 + half * 4 + 3;
  const runs = widths.slice(at, at + count);
  if (runs.length < count) return null;
  const module = runs.reduce((sum, width) => sum + width, 0) / (11 + half * 14);
  const middle = 3 + half * 4;
  const framing = [...runs.slice(0, 3), ...runs.slice(middle, middle + 5), ...runs.slice(-3)];
  // a quiet zone stands before every symbol
  if (!guards(framing, module) || (at > 0 && (widths[at - 1] ?? 0) < module * 4)) return null;
  let code = "";
  let parity = "";
  for (let place = 0; place < half * 2; place++) {
    const from = place < half ? 3 + place * 4 : middle + 5 + (place - half) * 4;
    const four = runs.slice(from, from + 4);
    let [digit, off] = digitOf(four, DIGITS);
    if (half === 6 && place < half) {
      const [mirrored, mirroredOff] = digitOf(four, MIRRORED);
      parity += mirroredOff < off ? "G" : "L";
      if (mirroredOff < off) [digit, off] = [mirrored, mirroredOff];
    }
    if (off > TOLERANCE) return null;
    code += String(digit);
  }
  if (half === 6) {
    const first = PARITY.indexOf(parity);
    if (first < 0) return null;
    code = `${first}${code}`;
  }
  return validBarcode(code) ? code : null;
}

function scan({ widths, dark }: Runs): string | null {
  for (let at = dark ? 0 : 1; at < widths.length; at += 2) {
    const found = symbolAt(widths, at, 6) ?? symbolAt(widths, at, 4);
    if (found) return found;
  }
  return null;
}

/** a threshold that follows the light across the line, for a picture lit from one side */
function localThreshold(line: ArrayLike<number>, middle: number): (at: number) => number {
  const reach = Math.max(8, Math.round(line.length / 16));
  const sums = [0];
  for (let at = 0; at < line.length; at++) sums.push((sums[at] ?? 0) + (line[at] ?? 0));
  return (at) => {
    const from = Math.max(0, at - reach);
    const to = Math.min(line.length, at + reach);
    const mean = ((sums[to] ?? 0) - (sums[from] ?? 0)) / (to - from);
    // a stretch of plain paper has no middle of its own
    return (mean + middle) / 2;
  };
}

/** the barcode one line of brightness crosses, read in either direction */
export function decodeLine(line: ArrayLike<number>): string | null {
  let low = 255;
  let high = 0;
  for (let at = 0; at < line.length; at++) {
    const value = line[at] ?? 0;
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  if (high - low < MIN_CONTRAST) return null;
  const middle = (low + high) / 2;
  const backwards = Array.from(line).toReversed();
  for (const way of [line, backwards]) {
    const found = scan(runsOf(way, () => middle)) ?? scan(runsOf(way, localThreshold(way, middle)));
    if (found) return found;
  }
  return null;
}

const LINES = 31;

/** looks across and then down the picture; a code counts only when two lines agree on it */
export function decodePixels(
  pixels: ArrayLike<number>,
  width: number,
  height: number,
): string | null {
  const bright = (x: number, y: number): number => {
    const at = (y * width + x) * 4;
    return (
      0.299 * (pixels[at] ?? 0) + 0.587 * (pixels[at + 1] ?? 0) + 0.114 * (pixels[at + 2] ?? 0)
    );
  };
  for (const across of [true, false]) {
    const length = across ? width : height;
    const depth = across ? height : width;
    const seen = new Map<string, number>();
    for (let step = 0; step < LINES; step++) {
      // from the middle outwards, where a code usually is
      const offset = Math.ceil(step / 2) * (step % 2 === 0 ? 1 : -1);
      const place = Math.round(depth * (0.5 + offset / (LINES + 3)));
      if (place < 0 || place >= depth) continue;
      const line = Float32Array.from({ length }, (_, index) =>
        across ? bright(index, place) : bright(place, index),
      );
      const found = decodeLine(line);
      if (!found) continue;
      const count = (seen.get(found) ?? 0) + 1;
      if (count === 2) return found;
      seen.set(found, count);
    }
  }
  return null;
}
