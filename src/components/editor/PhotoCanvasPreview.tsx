import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { BringToFront, Check, Copy, FlipHorizontal2, SendToBack, Trash2 } from "lucide-react";
import type { EditorSettings, PhotoTemplate, PlacedSticker } from "../../types";
import { CompositionCanvas } from "../common/CompositionCanvas";
import { StickerLayer, type StickerActions } from "../stickers/StickerLayer";

type Props = {
  template: PhotoTemplate;
  photos: (CanvasImageSource | null)[];
  settings: EditorSettings;
  transparent: boolean;
  className?: string;
  /** Enables on-canvas sticker editing. */
  stickers?: {
    selectedUid: string | null;
    actions: StickerActions;
    announcement: string;
  };
};

const STAGE_PADDING = 28;

/** Live editor preview: fits the composition into the stage and renders at device resolution. */
export function PhotoCanvasPreview({ template, photos, settings, transparent, className = "", stickers }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [draft, setDraft] = useState<PlacedSticker | null>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const ratio = template.width / template.height;
    const measure = () => {
      const availW = Math.max(0, stage.clientWidth - STAGE_PADDING * 2);
      const availH = Math.max(0, stage.clientHeight - STAGE_PADDING * 2);
      setWidth(Math.floor(Math.min(availW, availH * ratio)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [template]);

  // While a sticker is being dragged, render the draft instead of the committed value.
  const liveSettings = useMemo<EditorSettings>(
    () => (draft ? { ...settings, stickers: settings.stickers.map((s) => (s.uid === draft.uid ? draft : s)) } : settings),
    [settings, draft],
  );

  const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const renderWidth = Math.round(width * dpr);
  const selected = stickers ? liveSettings.stickers.find((s) => s.uid === stickers.selectedUid) ?? null : null;
  const index = selected ? liveSettings.stickers.indexOf(selected) : -1;

  const deselect = (e: PointerEvent<HTMLDivElement>) => {
    if (!stickers?.selectedUid) return;
    const target = e.target as HTMLElement;
    if (target === e.currentTarget || target.tagName === "CANVAS") stickers.actions.select(null);
  };

  return (
    <div ref={stageRef} onPointerDown={deselect} className={`bg-stage relative flex items-center justify-center rounded-[20px] ${className}`}>
      {width > 0 && (
        <div className={`animate-fade-in relative rounded-[4px] shadow-print ${transparent ? "bg-checker" : ""}`} style={{ width }}>
          <CompositionCanvas
            template={template}
            photos={photos}
            settings={liveSettings}
            renderWidth={renderWidth}
            label={`Live preview of your ${template.name} photo strip`}
            className="rounded-[4px]"
            layered
          />
          {stickers && (
            <StickerLayer template={template} stickers={liveSettings.stickers} selectedUid={stickers.selectedUid} actions={stickers.actions} onDraft={setDraft} />
          )}
        </div>
      )}

      {stickers && selected && (
        <div
          role="toolbar"
          aria-label="Selected sticker"
          className="animate-rise-in absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-line bg-surface/95 p-1 shadow-[0_10px_28px_-12px_rgb(36_35_42/0.5)] backdrop-blur-md"
        >
          <ToolButton label="Duplicate" onClick={() => stickers.actions.duplicate(selected.uid)}>
            <Copy className="size-4" />
          </ToolButton>
          <ToolButton label="Bring forward" disabled={index === liveSettings.stickers.length - 1} onClick={() => stickers.actions.layer(selected.uid, 1)}>
            <BringToFront className="size-4" />
          </ToolButton>
          <ToolButton label="Send backward" disabled={index === 0} onClick={() => stickers.actions.layer(selected.uid, -1)}>
            <SendToBack className="size-4" />
          </ToolButton>
          <ToolButton label="Flip" onClick={() => stickers.actions.flip(selected.uid)}>
            <FlipHorizontal2 className="size-4" />
          </ToolButton>
          <ToolButton label="Delete sticker" danger onClick={() => stickers.actions.remove(selected.uid)}>
            <Trash2 className="size-4" />
          </ToolButton>
          <span aria-hidden className="mx-1 h-5 w-px bg-line" />
          <button
            type="button"
            onClick={() => stickers.actions.select(null)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[13px] font-semibold text-canvas transition-colors hover:bg-ink/85"
          >
            <Check className="size-4" aria-hidden />
            Done
          </button>
        </div>
      )}

      {stickers && (
        <p role="status" aria-live="polite" className="sr-only">
          {stickers.announcement}
        </p>
      )}
    </div>
  );
}

function ToolButton({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex size-9 items-center justify-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-35 ${
        danger ? "text-danger hover:bg-danger/10" : "text-ink hover:bg-mist"
      }`}
    >
      <span aria-hidden>{children}</span>
    </button>
  );
}
