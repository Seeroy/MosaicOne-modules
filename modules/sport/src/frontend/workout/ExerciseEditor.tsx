import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Plus, Trash } from "@phosphor-icons/react";
import { EXERCISE_KINDS } from "../../shared/kinds.ts";
import { KIND_ICON } from "../common/kind-look.ts";
import { SetHead } from "./SetHead.tsx";
import { SetLine } from "./SetLine.tsx";
import { columnsOf, emptySet, type ExerciseRow } from "./workout-draft.ts";

export function ExerciseEditor({
  exercise,
  listId,
  onChange,
  onRemove,
}: {
  exercise: ExerciseRow;
  /** the datalist of known names */
  listId: string;
  onChange: (exercise: ExerciseRow) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const columns = columnsOf(exercise);
  return (
    <li className="bg-surface-warm rounded-control flex flex-col gap-2 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={exercise.name}
          list={listId}
          maxLength={80}
          placeholder={t("exercise.name")}
          aria-label={t("exercise.name")}
          onChange={(event) => onChange({ ...exercise, name: event.target.value })}
          className="min-w-40 flex-1 font-medium"
        />
        <SelectField
          aria-label={t("exercise.kind")}
          className="w-40"
          value={exercise.kind}
          onValueChange={(value) => {
            const kind = EXERCISE_KINDS.find((item) => item === value);
            if (kind) onChange({ ...exercise, kind });
          }}
          options={EXERCISE_KINDS.map((kind) => ({
            value: kind,
            label: t(`kinds.${kind}`),
            icon: KIND_ICON[kind],
          }))}
        />
        <Button variant="ghost" size="icon" aria-label={t("exercise.remove")} onClick={onRemove}>
          <Trash />
        </Button>
      </div>
      {exercise.sets.length > 0 && <SetHead columns={columns} />}
      <ul className="flex flex-col gap-1.5">
        {exercise.sets.map((row, index) => (
          <SetLine
            key={row.key}
            row={row}
            index={index}
            columns={columns}
            onChange={(next) =>
              onChange({
                ...exercise,
                sets: exercise.sets.map((item) => (item.key === next.key ? next : item)),
              })
            }
            onRemove={() =>
              onChange({ ...exercise, sets: exercise.sets.filter((item) => item.key !== row.key) })
            }
          />
        ))}
      </ul>
      <Button
        variant="ghost"
        size="sm"
        className="self-start"
        onClick={() =>
          onChange({ ...exercise, sets: [...exercise.sets, emptySet(exercise.sets.at(-1))] })
        }
      >
        <Plus weight="bold" aria-hidden="true" />
        {t("set.add")}
      </Button>
    </li>
  );
}
