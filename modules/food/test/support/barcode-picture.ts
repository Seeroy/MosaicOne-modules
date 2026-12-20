const LEFT = [
  "0001101",
  "0011001",
  "0010011",
  "0111101",
  "0100011",
  "0110001",
  "0101111",
  "0111011",
  "0110111",
  "0001011",
];
const RIGHT = LEFT.map((bits) => [...bits].map((bit) => (bit === "1" ? "0" : "1")).join(""));
const MIRRORED = RIGHT.map((bits) => [...bits].toReversed().join(""));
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

/** the bars of an EAN-13 or EAN-8 as ones and spaces as zeros, with quiet zones */
export function barsOf(code: string): string {
  const digits = [...code].map(Number);
  const first = digits.length === 13 ? (digits.shift() ?? 0) : null;
  const half = digits.length / 2;
  const parity = first === null ? "LLLL" : (PARITY[first] ?? "");
  const left = digits
    .slice(0, half)
    .map((digit, at) => (parity[at] === "G" ? MIRRORED : LEFT)[digit] ?? "");
  const right = digits.slice(half).map((digit) => RIGHT[digit] ?? "");
  const quiet = "0".repeat(11);
  return `${quiet}101${left.join("")}01010${right.join("")}101${quiet}`;
}

/** an RGBA picture of the bars, `scale` pixels a module, grey paper and soft ink */
export function pictureOf(
  code: string,
  scale: number,
  height = 60,
): { pixels: Uint8ClampedArray; width: number; height: number } {
  const bars = barsOf(code);
  const width = Math.round(bars.length * scale);
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = bars[Math.floor(x / scale)] === "1" ? 45 : 215;
      pixels.set([value, value, value, 255], (y * width + x) * 4);
    }
  }
  return { pixels, width, height };
}
