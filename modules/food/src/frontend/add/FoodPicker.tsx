import { useT } from "@mosaic/sdk/frontend";
import { SearchField } from "@mosaic/ui/components/search-field";
import { useDeferredValue, useState } from "react";
import { useCatalogue, useGoals } from "../api/use-food.ts";
import { RefusalNotice } from "../common/RefusalNotice.tsx";
import type { Chosen } from "../editor/found-item.ts";
import { FoodLine } from "./FoodLine.tsx";
import { FoodList } from "./FoodList.tsx";
import { OnlineResults } from "./OnlineResults.tsx";

const SHOWN_OWN = 6;

/** A search over the owner's catalogue and the built-in foods, with Open Food Facts one press away */
export function FoodPicker({ onPick }: { onPick: (chosen: Chosen) => void }) {
  const t = useT();
  const [typed, setTyped] = useState("");
  const query = useDeferredValue(typed.trim());
  const catalogue = useCatalogue(query);
  const goals = useGoals();
  const own = catalogue.data?.own.slice(0, SHOWN_OWN) ?? [];
  const basic = catalogue.data?.basic ?? [];
  const pick = (chosen: Chosen): void => {
    setTyped("");
    onPick(chosen);
  };
  return (
    <div className="flex flex-col gap-3">
      <SearchField value={typed} onChange={setTyped} label={t("picker.search")} />
      {catalogue.isError && <RefusalNotice error={catalogue.error} />}
      {own.length > 0 && (
        <FoodList title={t("picker.own")}>
          {own.map((product) => (
            <FoodLine
              key={product.id}
              food={product}
              favorite={product.favorite}
              onPick={() => pick({ own: product })}
            />
          ))}
        </FoodList>
      )}
      {basic.length > 0 && (
        <FoodList title={t("picker.basic")}>
          {basic.map((food) => (
            <FoodLine
              key={food.name}
              food={food}
              onPick={() => pick({ found: food, basic: true })}
            />
          ))}
        </FoodList>
      )}
      {query && catalogue.data && own.length + basic.length === 0 && (
        <p role="status" className="text-muted-foreground text-[13px]">
          {t("picker.nothing")}
        </p>
      )}
      {query.length >= 2 && goals.data?.online && <OnlineResults query={query} onPick={pick} />}
    </div>
  );
}
