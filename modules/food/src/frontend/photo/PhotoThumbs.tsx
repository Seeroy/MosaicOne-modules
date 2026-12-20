import { useT } from "@mosaic/sdk/frontend";
import { useEffect, useState } from "react";
import { PhotoThumb } from "./PhotoThumb.tsx";

/** The chosen photos, shown from the browser's own memory */
export function PhotoThumbs({
  files,
  onRemove,
}: {
  files: readonly File[];
  onRemove: (file: File) => void;
}) {
  const t = useT();
  const [shown, setShown] = useState<ReadonlyArray<{ file: File; url: string }>>([]);
  useEffect(() => {
    const made = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setShown(made);
    return () => {
      for (const { url } of made) URL.revokeObjectURL(url);
    };
  }, [files]);
  if (shown.length === 0) return null;
  return (
    <ul className="grid grid-cols-3 gap-2" aria-label={t("photo.title")}>
      {shown.map(({ file, url }, index) => (
        <PhotoThumb key={url} url={url} number={index + 1} onRemove={() => onRemove(file)} />
      ))}
    </ul>
  );
}
