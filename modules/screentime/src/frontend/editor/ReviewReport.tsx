import { cn } from "@mosaic/ui/lib/utils";
import { ProblemNote } from "./ProblemNote.tsx";
import { ReportFields } from "./ReportFields.tsx";
import { problemOf, type ReportForm } from "./report-form.ts";

export function ReviewReport({
  form,
  today,
  divided,
  onChange,
}: {
  form: ReportForm;
  today: string;
  divided: boolean;
  onChange: (form: ReportForm) => void;
}) {
  const problem = problemOf(form, today);
  return (
    <section className={cn("flex flex-col gap-3", divided && "border-border border-t pt-4")}>
      <ReportFields form={form} today={today} onChange={onChange} />
      {problem && <ProblemNote problem={problem} />}
    </section>
  );
}
