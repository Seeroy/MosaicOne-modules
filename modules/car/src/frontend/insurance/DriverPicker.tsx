import { useT } from "@mosaic/sdk/frontend";
import { Checkbox } from "@mosaic/ui/components/ui/checkbox";

export function DriverPicker({
  drivers,
  picked,
  onChange,
}: {
  drivers: readonly string[];
  picked: readonly string[];
  onChange: (picked: readonly string[]) => void;
}) {
  const t = useT();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">{t("fields.drivers")}</legend>
      {drivers.map((name) => (
        <label key={name} className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={picked.includes(name)}
            onCheckedChange={(checked) =>
              onChange(checked ? [...picked, name] : picked.filter((one) => one !== name))
            }
          />
          {name}
        </label>
      ))}
    </fieldset>
  );
}
