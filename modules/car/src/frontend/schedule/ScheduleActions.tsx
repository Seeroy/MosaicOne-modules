import { useAction, useT, useToast } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { BellRinging, PencilSimple, Sparkle } from "@phosphor-icons/react";
import { useSave } from "../api/use-save.ts";

export function ScheduleActions({
  car,
  name,
  empty,
  onEdit,
}: {
  car: string;
  name: string;
  empty: boolean;
  onEdit: () => void;
}) {
  const t = useT();
  const toast = useToast();
  const { run } = useAction();
  const remind = useSave("/schedule/reminders");
  return (
    <div className="grid grid-cols-2 gap-2">
      {!empty && (
        <Button
          variant="primary"
          className="col-span-2 h-12"
          loading={remind.isPending}
          onClick={() =>
            remind.mutate(
              { car },
              {
                onSuccess: () => toast.show(t("schedule.reminded")),
                onError: (error) => toast.fail(error),
              },
            )
          }
        >
          <BellRinging weight="bold" aria-hidden="true" />
          {t("schedule.remind")}
        </Button>
      )}
      <Button
        variant="outline"
        className="h-11"
        onClick={() => void run({ ask: t("schedule.fixAsk", { car: name }) })}
      >
        <Sparkle weight="fill" aria-hidden="true" />
        {t("schedule.fix")}
      </Button>
      <Button variant="outline" className="h-11" onClick={onEdit}>
        <PencilSimple weight="duotone" aria-hidden="true" />
        {t(empty ? "schedule.fill" : "schedule.change")}
      </Button>
      {!empty && <p className="text-meta col-span-2 px-1 text-xs">{t("schedule.hint")}</p>}
    </div>
  );
}
