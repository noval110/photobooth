import { Check, Download } from "lucide-react";
import { Button } from "../common/Button";
import type { ExportFormat } from "../../types";

type Props = {
  format: ExportFormat;
  variant: "primary" | "secondary";
  busy: boolean;
  done: boolean;
  disabled?: boolean;
  onDownload: (format: ExportFormat) => void;
};

export function DownloadButton({ format, variant, busy, done, disabled, onDownload }: Props) {
  const label = format === "png" ? "PNG" : "JPG";
  return (
    <Button
      variant={variant}
      size="lg"
      loading={busy}
      disabled={disabled}
      onClick={() => onDownload(format)}
      icon={done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <Download className="size-4" aria-hidden />}
      className="w-full"
    >
      {done ? `Downloaded ${label}` : `Download ${label}`}
    </Button>
  );
}
