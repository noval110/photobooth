import { CircleCheck } from "lucide-react";

type Props = { filename: string | null };

/** Inline confirmation that stays visible after the toast fades. */
export function SuccessFeedback({ filename }: Props) {
  if (!filename) return null;
  return (
    <p role="status" className="animate-fade-in flex items-start gap-2 rounded-xl bg-success/8 px-3.5 py-3 text-[13px] text-ink">
      <CircleCheck className="mt-px size-4 shrink-0 text-success" aria-hidden />
      <span>
        Download started: <span className="font-semibold break-all">{filename}</span>. Check your browser's downloads.
      </span>
    </p>
  );
}
