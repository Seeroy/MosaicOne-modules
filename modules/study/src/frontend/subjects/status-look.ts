import {
  ArrowUUpLeft,
  CheckCircle,
  CircleDashed,
  CircleHalf,
  type Icon,
  PaperPlaneTilt,
} from "@phosphor-icons/react";
import type { LabStatus } from "../../shared/states.ts";

export const STATUS_ICONS: Record<LabStatus, Icon> = {
  not_started: CircleDashed,
  in_progress: CircleHalf,
  ready: PaperPlaneTilt,
  submitted: CheckCircle,
  rework: ArrowUUpLeft,
};

/** the colour of a lab in the strip of its subject; the status is always said in words too */
export const STATUS_FILL: Record<LabStatus, string> = {
  not_started: "bg-track",
  in_progress: "bg-primary opacity-45",
  ready: "bg-primary",
  submitted: "bg-success",
  rework: "bg-warn",
};

export const STATUS_TEXT: Record<LabStatus, string> = {
  not_started: "text-meta",
  in_progress: "text-muted-foreground",
  ready: "text-accent-text",
  submitted: "text-success",
  rework: "text-warn",
};
