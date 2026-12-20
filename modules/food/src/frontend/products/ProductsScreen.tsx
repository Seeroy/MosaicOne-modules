import { type ScreenProps, useLinkedItem, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { SearchField } from "@mosaic/ui/components/search-field";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { Barcode, CookingPot, ListBullets, Package, Plus, Star } from "@phosphor-icons/react";
import { useDeferredValue, useState } from "react";
import { useProducts } from "../api/use-food.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import type { Opened } from "./opened.ts";
import { blankProduct } from "./product-form.ts";
import { ProductRow } from "./ProductRow.tsx";
import { ProductsWindow } from "./ProductsWindow.tsx";

type Filter = "all" | "favorite" | "recipe";

/** The screen at `/m/food/products`; `/m/food/products/<id>` opens that record */
export function ProductsScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const [typed, setTyped] = useState("");
  const query = useDeferredValue(typed.trim());
  const [filter, setFilter] = useState<Filter>("all");
  const products = useProducts(query, filter);
  const linked = useLinkedItem("/m/food/products", params?.["id"]);
  const [own, setOwn] = useState<Opened | null>(null);
  const opened: Opened | null = linked.id ? { kind: "saved", id: linked.id } : own;
  const found = products.data?.products;
  const close = (): void => {
    setOwn(null);
    linked.close();
  };
  const create = (): void => setOwn({ kind: "new", initial: blankProduct("food") });
  return (
    <Page>
      <PageHeader
        title={t("products.title")}
        subtitle={t("products.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setOwn({ kind: "barcode" })}>
              <Barcode weight="duotone" aria-hidden="true" />
              {t("barcode.title")}
            </Button>
            <Button variant="primary" onClick={create}>
              <Plus weight="bold" aria-hidden="true" />
              {t("product.new")}
            </Button>
          </div>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <Segmented<Filter>
          label={t("products.filter")}
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: t("products.all"), icon: ListBullets },
            { value: "favorite", label: t("products.favorites"), icon: Star },
            { value: "recipe", label: t("products.recipes"), icon: CookingPot },
          ]}
        />
        <div className="min-w-52 flex-1">
          <SearchField value={typed} onChange={setTyped} label={t("products.search")} />
        </div>
      </div>
      {products.isError && !found && (
        <LoadFailure error={products.error} onRetry={() => void products.refetch()} />
      )}
      {!found && !products.isError && <Skeleton label={t("loading")} />}
      {found?.length === 0 &&
        (query || filter !== "all" ? (
          <p role="status" className="text-muted-foreground text-sm">
            {t("products.nothing")}
          </p>
        ) : (
          <EmptyNote
            icon={Package}
            title={t("products.empty")}
            text={t("products.emptyText")}
            action={
              <Button variant="outline" onClick={create}>
                <Plus weight="bold" aria-hidden="true" />
                {t("product.new")}
              </Button>
            }
          />
        ))}
      {found && found.length > 0 && (
        <Card className="p-3">
          <ul className="divide-border divide-y">
            {found.map((product) => (
              <ProductRow
                key={product.id}
                product={product}
                onOpen={() => linked.open(product.id)}
              />
            ))}
          </ul>
        </Card>
      )}
      <ProductsWindow
        opened={opened}
        onOpen={setOwn}
        onSaved={(id) => {
          setOwn(null);
          linked.open(id);
        }}
        onClose={close}
      />
    </Page>
  );
}
