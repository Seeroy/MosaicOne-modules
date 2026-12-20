/** A segment being read: what a pattern took is blanked out, what is left names the exercise */
export function scanner(text: string) {
  let rest = text;
  const blank = (from: number, length: number): void => {
    rest = rest.slice(0, from) + " ".repeat(length) + rest.slice(from + length);
  };
  return {
    rest: (): string => rest,
    take(pattern: RegExp): RegExpExecArray | null {
      const match = pattern.exec(rest);
      if (match) blank(match.index, match[0].length);
      return match;
    },
    takeAll(pattern: RegExp): RegExpExecArray[] {
      const found: RegExpExecArray[] = [];
      for (let match = this.take(pattern); match; match = this.take(pattern)) found.push(match);
      return found;
    },
  };
}

export type Scanner = ReturnType<typeof scanner>;
