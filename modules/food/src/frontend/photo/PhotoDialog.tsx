import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Camera, PaperPlaneRight } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { IMAGE_ACCEPT } from "../../shared/contract.ts";
import { MEAL_KINDS, type MealKind } from "../../shared/kinds.ts";
import { MAX_IMAGES, MAX_TEXT } from "../../shared/limits.ts";
import { Field } from "../common/Field.tsx";
import { MEAL_ICONS } from "../common/meal-icons.ts";
import { PanelDialog } from "../common/PanelDialog.tsx";
import { PhotoThumbs } from "./PhotoThumbs.tsx";
import { useUpload } from "./use-upload.ts";

/** Photos of one meal with an optional hint; they leave the browser only on "Send" */
export function PhotoDialog({
  open,
  files,
  date,
  kind,
  onClose,
}: {
  open: boolean;
  files: readonly File[];
  date: string;
  kind: MealKind;
  onClose: () => void;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<readonly File[]>(() => files.slice(0, MAX_IMAGES));
  const [meal, setMeal] = useState(kind);
  const [hint, setHint] = useState("");
  const { upload, sending } = useUpload();

  const send = async (): Promise<void> => {
    if (await upload(chosen, { date, kind: meal, hint })) onClose();
  };

  return (
    <PanelDialog open={open} title={t("photo.title")} onClose={onClose}>
      <PhotoThumbs
        files={chosen}
        onRemove={(file) => setChosen(chosen.filter((f) => f !== file))}
      />
      <Button
        variant="outline"
        disabled={chosen.length >= MAX_IMAGES}
        onClick={() => input.current?.click()}
      >
        <Camera weight="duotone" aria-hidden="true" />
        {t("photo.choose", { n: MAX_IMAGES })}
      </Button>
      <input
        ref={input}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        hidden
        onChange={(event) => {
          const more = [...(event.target.files ?? [])];
          setChosen([...chosen, ...more].slice(0, MAX_IMAGES));
          event.target.value = "";
        }}
      />
      <Segmented
        label={t("field.kind")}
        value={meal}
        onChange={setMeal}
        options={MEAL_KINDS.map((value) => ({
          value,
          label: t(`meal.${value}`),
          icon: MEAL_ICONS[value],
        }))}
      />
      <Field label={t("photo.hint")}>
        {(id) => (
          <Input
            id={id}
            maxLength={MAX_TEXT}
            placeholder={t("photo.hintExample")}
            value={hint}
            onChange={(event) => setHint(event.target.value)}
          />
        )}
      </Field>
      <p className="text-meta text-xs">{t("photo.privacy")}</p>
      <Button
        variant="primary"
        size="lg"
        loading={sending}
        disabled={chosen.length === 0}
        onClick={() => void send()}
      >
        <PaperPlaneRight weight="duotone" aria-hidden="true" />
        {t("photo.send")}
      </Button>
    </PanelDialog>
  );
}
