import { Input } from "@mosaic/ui/components/ui/input";
import { cn } from "@mosaic/ui/lib/utils";
import { type ComponentProps, useId } from "react";

/** A labelled field of a number, a day or a time */
export function Field({
  label,
  value,
  onChange,
  className,
  ...props
}: Omit<ComponentProps<typeof Input>, "value" | "onChange"> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className={cn("flex min-w-24 flex-1 flex-col gap-1", className)}>
      <label htmlFor={id} className="text-muted-foreground text-xs">
        {label}
      </label>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="font-mono"
        {...props}
      />
    </div>
  );
}
