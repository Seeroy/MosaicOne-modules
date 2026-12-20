import { useT } from "@mosaic/sdk/frontend";
import type { ReactNode } from "react";
import { LoadFailure } from "./LoadFailure.tsx";
import { Skeleton } from "./Skeleton.tsx";

interface Reading<Data> {
  data: Data | undefined;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
}

/** what a screen shows while its data is on the way, when it failed, and once it is here */
export function Loaded<Data>({
  query,
  children,
}: {
  query: Reading<Data>;
  children: (data: Data) => ReactNode;
}) {
  const t = useT();
  if (query.data !== undefined) return children(query.data);
  if (query.isError) {
    return <LoadFailure error={query.error} onRetry={() => void query.refetch()} />;
  }
  return <Skeleton label={t("loading")} />;
}
