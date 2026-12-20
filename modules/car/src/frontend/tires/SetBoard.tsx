import { useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowsClockwise, Plus, Tire, Wrench } from "@phosphor-icons/react";
import { useState } from "react";
import type { TireSetView } from "../../shared/contract.ts";
import { useTires } from "../api/use-car.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { Loaded } from "../common/Loaded.tsx";
import { NewRecordDialog } from "../journal/NewRecordDialog.tsx";
import { MountedCard } from "./MountedCard.tsx";
import { SetDialog } from "./SetDialog.tsx";
import { SetList } from "./SetList.tsx";
import { SwapDialog } from "./SwapDialog.tsx";
import { SwapHistory } from "./SwapHistory.tsx";

type Opened = { kind: "edit" | "swap"; set: TireSetView | undefined } | null;

export function SetBoard({ car, archived }: { car: string; archived: boolean }) {
  const t = useT();
  const tires = useTires(car);
  const [opened, setOpened] = useState<Opened>(null);
  const [working, setWorking] = useState(false);
  const close = (): void => setOpened(null);
  const edit = (set: TireSetView | undefined) => setOpened({ kind: "edit", set });
  const swap = (set: TireSetView | undefined) => setOpened({ kind: "swap", set });
  return (
    <Loaded query={tires}>
      {({ sets, car: found }) => {
        const mounted = sets.find((set) => set.status === "mounted");
        const stored = sets.filter((set) => set.status === "stored");
        const retired = sets.filter((set) => set.status === "retired");
        return (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
            {sets.length === 0 && (
              <EmptyNote icon={Tire} title={t("tires.empty")} text={t("tires.emptyText")} />
            )}
            {mounted && <MountedCard set={mounted} onEdit={() => edit(mounted)} />}
            {!archived && (
              <>
                <Button variant="primary" className="h-12" onClick={() => swap(undefined)}>
                  <ArrowsClockwise weight="bold" aria-hidden="true" />
                  {t("tires.reshoe")}
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="h-11" onClick={() => setWorking(true)}>
                    <Wrench weight="duotone" aria-hidden="true" />
                    {t("tires.work")}
                  </Button>
                  <Button variant="outline" className="h-11" onClick={() => edit(undefined)}>
                    <Plus weight="bold" aria-hidden="true" />
                    {t("tires.one")}
                  </Button>
                </div>
              </>
            )}
            {stored.length > 0 && (
              <SetList
                title={t("tires.stored")}
                sets={stored}
                onEdit={edit}
                onPutOn={archived ? undefined : swap}
              />
            )}
            <SwapHistory car={car} currency={found?.currency ?? "RUB"} />
            {retired.length > 0 && (
              <Disclosure title={t("tires.archive", { n: retired.length })}>
                <SetList sets={retired} onEdit={edit} />
              </Disclosure>
            )}
            {opened?.kind === "edit" && <SetDialog car={car} set={opened.set} onClose={close} />}
            {opened?.kind === "swap" && (
              <SwapDialog
                car={car}
                currency={found?.currency ?? "RUB"}
                stored={stored}
                set={opened.set}
                onClose={close}
              />
            )}
            {working && (
              <NewRecordDialog type="tires" car={car} onClose={() => setWorking(false)} />
            )}
          </div>
        );
      }}
    </Loaded>
  );
}
