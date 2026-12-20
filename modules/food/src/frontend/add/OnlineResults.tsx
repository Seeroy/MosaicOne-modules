import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { GlobeSimple } from "@phosphor-icons/react";
import type { Chosen } from "../editor/found-item.ts";
import { useOnlineSearch } from "../api/use-lookup.ts";
import { RefusalNotice } from "../common/RefusalNotice.tsx";
import { FoodLine } from "./FoodLine.tsx";
import { FoodList } from "./FoodList.tsx";

/** Open Food Facts is asked only by this button, with the words typed and nothing else */
export function OnlineResults({
  query,
  onPick,
}: {
  query: string;
  onPick: (chosen: Chosen) => void;
}) {
  const t = useT();
  const search = useOnlineSearch();
  // an answer to other words than those in the field would mislead
  const fresh = search.variables === query;
  const found = fresh ? search.data?.found : undefined;
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        loading={search.isPending}
        disabled={query.length < 2}
        onClick={() => search.mutate(query)}
      >
        <GlobeSimple weight="duotone" aria-hidden="true" />
        {t("picker.online")}
      </Button>
      <p className="text-meta text-xs">{t("picker.onlinePrivacy")}</p>
      {fresh && search.isError && <RefusalNotice error={search.error} />}
      {found?.length === 0 && (
        <p role="status" className="text-muted-foreground text-[13px]">
          {t("picker.onlineNothing")}
        </p>
      )}
      {found && found.length > 0 && (
        <FoodList title={t("picker.fromOnline")}>
          {found.map((food, index) => (
            <FoodLine
              // the service may name one barcode twice
              key={`${food.barcode ?? food.name}-${index}`}
              food={food}
              onPick={() => onPick({ found: food })}
            />
          ))}
        </FoodList>
      )}
    </div>
  );
}
