import type {
  Channel,
  Color,
  Device,
  ItemKind,
  LimitPeriod,
  Match,
  Source,
} from "../shared/kinds.ts";

export interface Category {
  id: string;
  name: string;
  color: Color;
  position: number;
}

export interface Rule {
  id: string;
  pattern: string;
  key: string;
  match: Match;
  categoryId: string;
}

export interface UsageDay {
  date: string;
  device: Device;
  totalMinutes: number | null;
  source: Source;
}

export interface Usage {
  date: string;
  device: Device;
  kind: ItemKind;
  name: string;
  key: string;
  minutes: number;
}

export interface Limit {
  id: string;
  categoryId: string | null;
  period: LimitPeriod;
  minutes: number;
  channel: Channel;
  enabled: boolean;
}
