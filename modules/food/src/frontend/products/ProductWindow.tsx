import { useLocale, useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import { useProduct } from "../api/use-food.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { MissingRecord } from "../common/MissingRecord.tsx";
import { ProductDialog } from "./ProductDialog.tsx";
import { formOfProduct } from "./product-form.ts";

export function ProductWindow({
  open,
  id,
  onClose,
}: {
  open: boolean;
  id: string;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const found = useProduct(id);
  const [product, setProduct] = useState(found.data?.product);
  if (product === undefined && found.data) setProduct(found.data.product);
  // a failed read in the background must not close a form that is being filled
  if (product === undefined && found.isError) {
    return open && <LoadFailure error={found.error} onRetry={() => void found.refetch()} />;
  }
  if (product === undefined) {
    return (
      <p role="status" className="sr-only">
        {t("loading")}
      </p>
    );
  }
  if (product === null) return <MissingRecord open={open} onClose={onClose} />;
  return (
    <ProductDialog
      open={open}
      id={product.id}
      initial={formOfProduct(product, locale)}
      onClose={onClose}
    />
  );
}
