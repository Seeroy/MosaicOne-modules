import {
  Calendar,
  CalendarBlank,
  CalendarDots,
  CalendarPlus,
  type Icon,
  Infinity as Forever,
} from "@phosphor-icons/react";

const ICONS: Partial<Record<string, Icon>> = {
  month: CalendarBlank,
  quarter: CalendarDots,
  half: CalendarDots,
  year: Calendar,
  all: Forever,
  dates: CalendarPlus,
};

export const periodIcon = (value: string): Icon => ICONS[value] ?? CalendarBlank;
