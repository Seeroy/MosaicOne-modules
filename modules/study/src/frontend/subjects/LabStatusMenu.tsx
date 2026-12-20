import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@mosaic/ui/components/ui/dropdown-menu";
import { cn } from "@mosaic/ui/lib/utils";
import { CaretDown } from "@phosphor-icons/react";
import { LAB_STATUSES, type LabStatus } from "../../shared/states.ts";
import { STATUS_ICONS, STATUS_TEXT } from "./status-look.ts";

/** the status of a lab is changed where it is read */
export function LabStatusMenu({
  status,
  name,
  disabled,
  onChange,
}: {
  status: LabStatus;
  name: string;
  disabled: boolean;
  onChange: (status: LabStatus) => void;
}) {
  const t = useT();
  const Current = STATUS_ICONS[status];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            disabled={disabled}
            aria-label={t("lab.statusOf", { name, status: t(`status.${status}`) })}
            className={cn("shrink-0", STATUS_TEXT[status])}
          >
            <Current weight="duotone" aria-hidden="true" />
            {t(`status.${status}`)}
            <CaretDown aria-hidden="true" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuRadioGroup
          value={status}
          onValueChange={(next) => {
            const chosen = LAB_STATUSES.find((value) => value === next);
            if (chosen) onChange(chosen);
          }}
        >
          {LAB_STATUSES.map((value) => {
            const Glyph = STATUS_ICONS[value];
            return (
              <DropdownMenuRadioItem key={value} value={value}>
                <Glyph weight="duotone" className={STATUS_TEXT[value]} aria-hidden="true" />
                {t(`status.${value}`)}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
