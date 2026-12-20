import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { CookingPot, Package, Star } from "@phosphor-icons/react";
import type { ProductView } from "../../shared/contract.ts";
import { macroText, numberText } from "../../shared/format.ts";
import { useSend } from "../api/use-send.ts";

export function ProductRow({ product, onOpen }: { product: ProductView; onOpen: () => void }) {
  const t = useT();
  const locale = useLocale();
  const { send, busy } = useSend();
  const Mark = product.kind === "recipe" ? CookingPot : Package;
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        onClick={onOpen}
        className="hover:bg-surface-warm focus-visible:ring-ring rounded-small flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-2 py-2.5 text-left outline-none focus-visible:ring-2"
      >
        <Mark weight="duotone" className="text-accent-text size-5 shrink-0" aria-hidden="true" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="flex items-baseline gap-2">
            <span className="truncate text-[13px] font-medium">{product.name}</span>
            {product.brand && <span className="text-meta truncate text-xs">{product.brand}</span>}
          </span>
          <span className="text-muted-foreground font-mono text-[11px]">
            {t("unit.per100", { n: numberText(product.kcal, locale) })},{" "}
            {macroText(
              { protein: product.protein ?? 0, fat: product.fat ?? 0, carbs: product.carbs ?? 0 },
              t,
            )}
          </span>
        </span>
      </button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-pressed={product.favorite}
        aria-label={t("products.favoriteOf", { name: product.name })}
        disabled={busy}
        onClick={() =>
          void send({
            method: "PUT",
            path: "/product/favorite",
            body: { id: product.id, favorite: !product.favorite },
          })
        }
      >
        <Star
          weight={product.favorite ? "fill" : "regular"}
          className={product.favorite ? "text-accent-text" : "text-meta"}
          aria-hidden="true"
        />
      </Button>
    </li>
  );
}
