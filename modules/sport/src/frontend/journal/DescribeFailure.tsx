import { useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";

/** the words stay in the field, and the form takes them over as a note */
export function DescribeFailure({ unread, onForm }: { unread: boolean; onForm: () => void }) {
  const t = useT();
  // either nothing could be told from the words, or the request itself failed
  const key = unread ? "errors.SPORT_NOT_UNDERSTOOD" : "describe.failed";
  return (
    <ErrorNotice
      title={t(`${key}.title`)}
      explanation={t(`${key}.explanation`)}
      hint={t(`${key}.action`)}
      action={t("describe.form")}
      onAction={onForm}
    />
  );
}
