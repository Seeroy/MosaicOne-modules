import { useRecord } from "../api/use-car.ts";
import { FailedDialog } from "../common/FailedDialog.tsx";
import { RecordDialog } from "./RecordDialog.tsx";

/** The window of the record the address names */
export function RecordWindow({ id, onClose }: { id: string | undefined; onClose: () => void }) {
  const record = useRecord(id);
  if (id === undefined) return null;
  if (record.data) return <RecordDialog key={id} detail={record.data} onClose={onClose} />;
  if (!record.isError) return null;
  return (
    <FailedDialog error={record.error} onRetry={() => void record.refetch()} onClose={onClose} />
  );
}
