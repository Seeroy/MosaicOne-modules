import { useT } from "@mosaic/sdk/frontend";
import { Camera } from "@phosphor-icons/react";
import { useUpload } from "../api/use-upload.ts";
import { FilePick } from "../common/FilePick.tsx";

export function CarPhoto({ car }: { car: string }) {
  const t = useT();
  const upload = useUpload("/car/photo", { car });
  return (
    <div>
      <FilePick
        label={t("car.photo")}
        icon={Camera}
        accept="image/jpeg,image/png,image/webp"
        loading={upload.busy}
        onFiles={upload.pick}
      />
    </div>
  );
}
