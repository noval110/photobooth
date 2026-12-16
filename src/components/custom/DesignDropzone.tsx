import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { CircleAlert, ImageUp, LoaderCircle } from "lucide-react";
import { DESIGN_ACCEPT } from "../../services/customTemplateStore";

type Props = {
  onFile: (file: File, note?: string) => void;
  busy: boolean;
  error: string | null;
  /** Also accept an image pasted from the clipboard (Ctrl/Cmd+V). */
  acceptPaste?: boolean;
};

/** Pick the first file and say so when several were dropped. */
function first(files: FileList | null | undefined): { file: File; note?: string } | null {
  if (!files?.length) return null;
  return { file: files[0], note: files.length > 1 ? `You dropped ${files.length} files, so we used the first one.` : undefined };
}

/** Upload area: click to browse, drag a file in, or paste an image. */
export function DesignDropzone({ onFile, busy, error, acceptPaste = true }: Props) {
  const inputId = useId();
  const errorId = useId();
  const [over, setOver] = useState(false);
  const depth = useRef(0);

  useEffect(() => {
    if (!acceptPaste) return;
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (!file) return;
      e.preventDefault();
      onFile(file.name ? file : new File([file], "pasted-design.png", { type: file.type }));
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [acceptPaste, onFile]);

  const onDragEnter = (e: DragEvent) => {
    if (![...e.dataTransfer.types].includes("Files")) return;
    e.preventDefault();
    depth.current++;
    setOver(true);
  };
  const onDragLeave = () => {
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setOver(false);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    depth.current = 0;
    setOver(false);
    if (busy) return;
    const picked = first(e.dataTransfer.files);
    if (picked) onFile(picked.file, picked.note);
  };

  return (
    <div>
      <label
        htmlFor={inputId}
        onDragEnter={onDragEnter}
        onDragOver={(e) => {
          if ([...e.dataTransfer.types].includes("Files")) e.preventDefault();
        }}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        data-dropzone
        className={`group relative flex min-h-[320px] cursor-pointer flex-col items-center justify-center gap-4 rounded-[24px] border-2 border-dashed px-6 py-12 text-center transition-[background-color,border-color] duration-150 focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-lavender sm:min-h-[420px] ${
          over ? "border-plum bg-lavender-soft/70" : error ? "border-danger/50 bg-danger/5" : "border-lavender/45 bg-surface hover:border-lavender hover:bg-mist/50"
        } ${busy ? "pointer-events-none" : ""}`}
      >
        <input
          id={inputId}
          type="file"
          accept={DESIGN_ACCEPT}
          className="sr-only"
          disabled={busy}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => {
            const picked = first(e.currentTarget.files);
            // Reset so choosing the same file again still fires `change`.
            e.currentTarget.value = "";
            if (picked) onFile(picked.file, picked.note);
          }}
        />
        <span
          aria-hidden
          className={`flex size-16 items-center justify-center rounded-[20px] transition-transform duration-200 ${
            over ? "scale-110 bg-plum text-white" : "bg-lavender-soft text-plum group-hover:scale-105"
          }`}
        >
          {busy ? <LoaderCircle className="size-7 animate-spin" /> : <ImageUp className="size-7" />}
        </span>
        {busy ? (
          <span role="status" className="font-display text-[18px] font-bold text-ink">
            Reading your design…
          </span>
        ) : (
          <span className="flex flex-col items-center gap-1.5">
            <span className="font-display text-[20px] leading-tight font-bold text-ink">{over ? "Drop it here" : "Drop your design here"}</span>
            <span className="text-[14px] text-ink-soft">
              or <span className="font-semibold text-plum underline decoration-lavender/60 underline-offset-4">browse your files</span>
              <span className="hidden sm:inline">, or paste it with Ctrl+V</span>
            </span>
          </span>
        )}
        <span className="flex flex-wrap items-center justify-center gap-1.5 text-[12px] font-semibold text-ink-soft">
          {["PNG", "JPG", "WebP"].map((f) => (
            <span key={f} className="rounded-full bg-mist px-2.5 py-1">
              {f}
            </span>
          ))}
          <span className="px-1 text-ink-muted">·</span>
          <span>up to 10 MB</span>
        </span>
        <span className="max-w-sm text-[13px] leading-relaxed text-ink-soft">
          Transparent PNG frames work best: we find the see-through holes and put your photos in them.
        </span>
      </label>
      {error && (
        <p id={errorId} role="alert" className="mt-3 flex gap-2 rounded-xl bg-danger/8 px-3.5 py-3 text-[13px] leading-snug text-ink">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
