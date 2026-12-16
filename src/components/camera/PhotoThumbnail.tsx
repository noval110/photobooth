import { RotateCcw } from "lucide-react";
import type { CapturedPhoto } from "../../types";

type Props = {
  index: number;
  photo: CapturedPhoto | null;
  active: boolean;
  aspect: number;
  disabled: boolean;
  onRetake: (index: number) => void;
};

export function PhotoThumbnail({ index, photo, active, aspect, disabled, onRetake }: Props) {
  return (
    <div className="group @container relative">
      <div
        className={`relative overflow-hidden rounded-xl transition-shadow duration-200 ${
          active ? "ring-2 ring-lavender ring-offset-2 ring-offset-surface" : ""
        } ${photo ? "bg-ink" : "border border-dashed border-ink-muted/50 bg-mist"}`}
        style={{ aspectRatio: `${aspect}` }}
      >
        {photo ? (
          <img
            src={photo.url}
            alt={`Photo ${index + 1}`}
            className="size-full animate-fade-in object-cover"
            draggable={false}
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center font-display text-lg font-bold text-ink-muted">
            {index + 1}
          </span>
        )}
        {photo && (
          <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/50 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums backdrop-blur-sm">
            {index + 1}
          </span>
        )}
      </div>
      {photo && (
        <button
          type="button"
          onClick={() => onRetake(index)}
          disabled={disabled}
          aria-label={`Retake photo ${index + 1}`}
          title={`Retake photo ${index + 1}`}
          className="absolute top-1.5 right-1.5 inline-flex size-7 items-center justify-center gap-1 rounded-full bg-surface/95 @[120px]:w-auto @[120px]:px-2.5 text-[11px] font-semibold text-ink shadow-[0_1px_3px_rgb(36_35_42/0.2)] transition-[background-color,opacity] duration-150 hover:bg-white disabled:opacity-0"
        >
          <RotateCcw className="size-3" aria-hidden />
          <span className="hidden @[120px]:inline">Retake</span>
        </button>
      )}
    </div>
  );
}
