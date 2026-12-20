import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Barcode, Camera, MagnifyingGlass } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { validBarcode } from "../../domain/barcode.ts";
import type { Found, ProductView } from "../../shared/contract.ts";
import { useBarcode } from "../api/use-lookup.ts";
import { RefusalNotice } from "../common/RefusalNotice.tsx";
import type { Chosen } from "../editor/found-item.ts";
import { FoodLine } from "./FoodLine.tsx";
import { FoodList } from "./FoodList.tsx";
import { readBarcode } from "./read-barcode.ts";

type Reading = "idle" | "looking" | "none" | "notPicture";

/** A barcode read from a photo here in the browser, or typed, then looked up by its digits alone */
export function BarcodeField({
  onPick,
  onUnknown,
}: {
  onPick: (chosen: Chosen) => void;
  /** a way on for a code nobody knows */
  onUnknown?: ((code: string) => void) | undefined;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [reading, setReading] = useState<Reading>("idle");
  const lookup = useBarcode();
  const digits = code.replace(/\s/g, "");
  const answer = lookup.variables === digits ? lookup.data : undefined;
  const food: ProductView | Found | null = answer ? (answer.own ?? answer.found) : null;

  const ask = (value: string): void => {
    if (validBarcode(value)) lookup.mutate(value);
  };
  const read = async (photo: File): Promise<void> => {
    setReading("looking");
    try {
      const found = await readBarcode(photo);
      setReading(found ? "idle" : "none");
      if (!found) return;
      setCode(found);
      ask(found);
    } catch {
      setReading("notPicture");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Button
        variant="outline"
        loading={reading === "looking"}
        onClick={() => input.current?.click()}
      >
        <Camera weight="duotone" aria-hidden="true" />
        {t(reading === "looking" ? "barcode.reading" : "barcode.photo")}
      </Button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void read(file);
        }}
      />
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          ask(digits);
        }}
      >
        <Input
          inputMode="numeric"
          className="font-mono"
          aria-label={t("barcode.digits")}
          placeholder={t("barcode.digits")}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setReading("idle");
          }}
        />
        <Button type="submit" loading={lookup.isPending} disabled={!validBarcode(digits)}>
          <MagnifyingGlass weight="duotone" aria-hidden="true" />
          {t("barcode.find")}
        </Button>
      </form>
      <p role="status" className="text-muted-foreground text-xs empty:hidden">
        {reading === "none" && t("barcode.none")}
        {reading === "notPicture" && t("barcode.notPicture")}
        {reading === "idle" && digits.length >= 8 && !validBarcode(digits) && t("barcode.wrong")}
      </p>
      <p className="text-meta text-xs">{t("barcode.privacy")}</p>
      {lookup.isError && lookup.variables === digits && <RefusalNotice error={lookup.error} />}
      {answer && food && (
        <FoodList title={t(answer.own ? "picker.own" : "picker.fromOnline")}>
          <FoodLine
            food={food}
            onPick={() => onPick(answer.own ? { own: answer.own } : { found: food })}
          />
        </FoodList>
      )}
      {answer && !food && (
        <div className="flex flex-col items-start gap-2">
          <p role="status" className="text-muted-foreground text-[13px]">
            {t("barcode.unknown")}
          </p>
          {onUnknown && (
            <Button variant="outline" size="sm" onClick={() => onUnknown(digits)}>
              <Barcode weight="duotone" aria-hidden="true" />
              {t("barcode.addOwn")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
