export interface Cell {
  text: string;
  /** a number of a spreadsheet, written the machine way */
  numeric: boolean;
}

export type Table = Cell[][];

export const textCell = (text: string): Cell => ({ text, numeric: false });
