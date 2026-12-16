import { useId, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { RotateCw } from "lucide-react";
import { STICKER_SIZE, stickerLabel } from "../../data/stickers";
import { getStickerAsset } from "../../services/stickerStore";
import type { PhotoTemplate, PlacedSticker } from "../../types";

export type StickerActions = {
  select: (uid: string | null) => void;
  commit: (uid: string, patch: Partial<Omit<PlacedSticker, "uid" | "assetId">>) => void;
  remove: (uid: string) => void;
  duplicate: (uid: string) => void;
  layer: (uid: string, direction: 1 | -1) => void;
  flip: (uid: string) => void;
  announce: (message: string) => void;
};

type Props = {
  template: PhotoTemplate;
  /** Stickers with any in-progress gesture already applied. */
  stickers: PlacedSticker[];
  selectedUid: string | null;
  actions: StickerActions;
  onDraft: (draft: PlacedSticker | null) => void;
};

type Gesture = {
  kind: "move" | "resize" | "rotate";
  uid: string;
  pointerId: number;
  start: PlacedSticker;
  px: number;
  py: number;
  rect: DOMRect;
  cx: number;
  cy: number;
  a0: number;
  d0: number;
  moved: boolean;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const normalizeDeg = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
/** Gentle snap to upright and quarter turns. */
const snap = (d: number) => {
  const nearest = Math.round(d / 90) * 90;
  return Math.abs(d - nearest) < 4 ? normalizeDeg(nearest) : d;
};

/**
 * Transparent interaction boxes laid over the preview canvas. The canvas draws
 * the stickers (same renderer as the export); this layer only handles input.
 */
export function StickerLayer({ template, stickers, selectedUid, actions, onDraft }: Props) {
  const layerRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const draft = useRef<PlacedSticker | null>(null);
  const hintId = useId();
  const W = template.width;
  const H = template.height;
  const short = Math.min(W, H);

  const begin = (e: PointerEvent<HTMLElement>, kind: Gesture["kind"], s: PlacedSticker) => {
    if (e.button !== 0 || !layerRef.current) return;
    e.stopPropagation();
    const rect = layerRef.current.getBoundingClientRect();
    const cx = rect.left + s.x * rect.width;
    const cy = rect.top + s.y * rect.height;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      kind,
      uid: s.uid,
      pointerId: e.pointerId,
      start: s,
      px: e.clientX,
      py: e.clientY,
      rect,
      cx,
      cy,
      a0: Math.atan2(e.clientY - cy, e.clientX - cx),
      d0: Math.max(8, Math.hypot(e.clientX - cx, e.clientY - cy)),
      moved: false,
    };
    if (selectedUid !== s.uid) actions.select(s.uid);
  };

  const move = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.px;
    const dy = e.clientY - g.py;
    if (!g.moved && Math.hypot(dx, dy) < 3) return;
    g.moved = true;
    let next = g.start;
    if (g.kind === "move") {
      next = { ...g.start, x: clamp(g.start.x + dx / g.rect.width, 0, 1), y: clamp(g.start.y + dy / g.rect.height, 0, 1) };
    } else if (g.kind === "resize") {
      const d = Math.hypot(e.clientX - g.cx, e.clientY - g.cy);
      next = { ...g.start, size: clamp((g.start.size * d) / g.d0, STICKER_SIZE.min, STICKER_SIZE.max) };
    } else {
      const a = Math.atan2(e.clientY - g.cy, e.clientX - g.cx);
      const r = normalizeDeg(g.start.rotation + ((a - g.a0) * 180) / Math.PI);
      next = { ...g.start, rotation: e.shiftKey ? normalizeDeg(Math.round(r / 15) * 15) : snap(r) };
    }
    draft.current = next;
    onDraft(next);
  };

  const end = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gesture.current = null;
    const d = draft.current;
    draft.current = null;
    if (g.moved && d) {
      actions.commit(g.uid, { x: d.x, y: d.y, size: d.size, rotation: d.rotation });
      actions.announce(g.kind === "move" ? "Sticker moved" : g.kind === "resize" ? `Resized to ${Math.round(d.size * 100)}%` : `Rotated to ${Math.round(d.rotation)} degrees`);
    }
    onDraft(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, s: PlacedSticker) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const turn = e.shiftKey ? 15 : 5;
    let patch: Partial<PlacedSticker> | null = null;
    let message = "";
    switch (e.key) {
      case "ArrowLeft":
        patch = { x: clamp(s.x - step, 0, 1) };
        message = "Moved left";
        break;
      case "ArrowRight":
        patch = { x: clamp(s.x + step, 0, 1) };
        message = "Moved right";
        break;
      case "ArrowUp":
        patch = { y: clamp(s.y - step, 0, 1) };
        message = "Moved up";
        break;
      case "ArrowDown":
        patch = { y: clamp(s.y + step, 0, 1) };
        message = "Moved down";
        break;
      case "+":
      case "=":
        patch = { size: clamp(s.size * 1.08, STICKER_SIZE.min, STICKER_SIZE.max) };
        message = "Bigger";
        break;
      case "-":
      case "_":
        patch = { size: clamp(s.size / 1.08, STICKER_SIZE.min, STICKER_SIZE.max) };
        message = "Smaller";
        break;
      case "]":
        patch = { rotation: normalizeDeg(s.rotation + turn) };
        message = "Rotated right";
        break;
      case "[":
        patch = { rotation: normalizeDeg(s.rotation - turn) };
        message = "Rotated left";
        break;
      case "Delete":
      case "Backspace":
        e.preventDefault();
        actions.remove(s.uid);
        return;
      case "PageUp":
        e.preventDefault();
        actions.layer(s.uid, 1);
        return;
      case "PageDown":
        e.preventDefault();
        actions.layer(s.uid, -1);
        return;
      case "Escape":
        actions.select(null);
        e.currentTarget.blur();
        return;
      case "d":
      case "D":
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          actions.duplicate(s.uid);
        }
        return;
      default:
        return;
    }
    e.preventDefault();
    if (selectedUid !== s.uid) actions.select(s.uid);
    actions.commit(s.uid, patch);
    actions.announce(message);
  };

  return (
    <div ref={layerRef} className="pointer-events-none absolute inset-0">
      <p id={hintId} className="sr-only">
        Drag to move. Arrow keys move, plus and minus resize, square brackets rotate, Page Up and Page Down change the layer, Delete removes.
      </p>
      {stickers.map((s, index) => {
        const asset = getStickerAsset(s.assetId);
        if (!asset) return null;
        const selected = s.uid === selectedUid;
        const w = s.size * short;
        const h = (w * asset.height) / asset.width;
        return (
          <button
            key={s.uid}
            type="button"
            aria-label={`${stickerLabel(asset)} sticker`}
            aria-describedby={hintId}
            aria-pressed={selected}
            data-sticker={s.uid}
            onPointerDown={(e) => begin(e, "move", s)}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={end}
            onKeyDown={(e) => onKeyDown(e, s)}
            onFocus={() => selectedUid !== s.uid && actions.select(s.uid)}
            className={`pointer-events-auto absolute cursor-grab touch-none rounded-[6px] select-none [-webkit-user-select:none] focus-visible:outline-none active:cursor-grabbing ${
              selected ? "" : "hover:outline-2 hover:outline-white/70 hover:outline-dashed"
            }`}
            style={{
              left: `${s.x * 100}%`,
              top: `${s.y * 100}%`,
              width: `${(w / W) * 100}%`,
              height: `${(h / H) * 100}%`,
              transform: `translate(-50%, -50%) rotate(${s.rotation}deg)`,
              zIndex: selected ? stickers.length + 1 : index + 1,
            }}
          >
            {selected && (
              <>
                <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[6px] outline-2 outline-white outline-dashed [box-shadow:0_0_0_1.5px_rgb(36_35_42/0.45)]" />
                <span aria-hidden className="pointer-events-none absolute -top-8 left-1/2 h-8 w-0.5 -translate-x-1/2 bg-white [box-shadow:0_0_0_1px_rgb(36_35_42/0.35)]" />
                <span
                  aria-hidden
                  data-handle="rotate"
                  onPointerDown={(e) => begin(e, "rotate", s)}
                  className="absolute -top-[52px] left-1/2 flex size-8 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full bg-white text-ink shadow-[0_2px_8px_rgb(36_35_42/0.35)]"
                >
                  <RotateCw className="size-4" />
                </span>
                <span
                  aria-hidden
                  data-handle="resize"
                  onPointerDown={(e) => begin(e, "resize", s)}
                  className="absolute -right-3.5 -bottom-3.5 size-7 cursor-nwse-resize touch-none rounded-full border-[3px] border-plum bg-white shadow-[0_2px_8px_rgb(36_35_42/0.35)]"
                />
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
