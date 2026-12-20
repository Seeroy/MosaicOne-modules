import {
  AlarmIcon,
  BarbellIcon,
  CalendarCheckIcon,
  ClockCountdownIcon,
  CoffeeIcon,
  FireIcon,
  type Icon,
  MoonStarsIcon,
  PersonSimpleRunIcon,
} from "@phosphor-icons/react";
import type { Factor } from "../../shared/kinds.ts";

export const FACTOR_ICONS = {
  workout: BarbellIcon,
  hardWorkout: FireIcon,
  lateWorkout: PersonSimpleRunIcon,
  lateEvent: ClockCountdownIcon,
  busyDay: CalendarCheckIcon,
  earlyStart: AlarmIcon,
  weekend: CoffeeIcon,
  lateBed: MoonStarsIcon,
} as const satisfies Record<Factor, Icon>;
