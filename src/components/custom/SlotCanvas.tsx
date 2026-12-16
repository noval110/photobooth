import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { buildCustomTemplate, clampRect, MIN_SLOT } from "../../data/customTemplate";
import { hasTransparentOutput } from "../../services/canvasService";
import type { CustomTemplateConfig, EditorSettings, NormalizedRect } from "../../types";
import { HANDLES, moveRect, resizeRect, snapMove, snapResize, snapTargets, type Guides, type Handle, type SnapTargets } from "../../utils/rectGeometry";
import { CompositionCanvas } from "../common/CompositionCanvas";

export type RectTarget = { kind: "slot"; id: string } | { kind: "area" };

type Props = {
  config: CustomTemplateConfig;
  /** One drawable (or null for an outline-only slot) per slot. */
  photos: (CanvasImageSource | null)[];
  settings: EditorSettings;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** A finished move/resize (pointer or keyboard). */
  onCommit: (target: RectTarget, rect: NormalizedRect) => void;
  onDelete: (id: string) => void;
  onAnnounce: (message: string) => void;
  /** Edit the composition area instead of the slots. */
  editArea: boolean;
  className?: string;
};

type Gesture = {
  target: RectTarget;
  handle: Handle | null;
  pointerId: number;
  el: HTMLElement;
  start: NormalizedRect;
  px: number;
  py: number;
  boxW: number;
  boxH: number;
  targets: SnapTargets;
  moved: boolean;
};

type Live = { target: RectTarget; rect: NormalizedRect; guides: Guides } | null;

const STAGE_PADDING = 28;
/** Snap distance in CSS px. */
const SNAP_PX = 6;
const AREA_MIN = { width: 0.1, height: 0.1 };
const SLOT_MIN = { width: MIN_SLOT, height: MIN_SLOT };

const HANDLE_POS: Record<Handle, string> = {
  nw: "left-0 top-0 cursor-nwse-resize",
  n: "left-1/2 top-0 cursor-ns-resize",
  ne: "left-full top-0 cursor-nesw-resize",
  e: "left-full top-1/2 cursor-ew-resize",
  se: "left-full top-full cursor-nwse-resize",
  s: "left-1/2 top-full cursor-ns-resize",
  sw: "left-0 top-full cursor-nesw-resize",
  w: "left-0 top-1/2 cursor-ew-resize",
};

const sameTarget = (a: RectTarget | undefined, b: RectTarget) =>
  !!a && a.kind === b.kind && (a.kind === "area" || (b.kind === "slot" && a.id === b.id));

/**
 * The slot editor stage. The composition is drawn by the real renderer (so it
 * matches the export); transparent boxes on top only handle input.
 */
export function SlotCanvas({ config, photos, settings, selectedId, onSelect, onCommit, onDelete, onAnnounce, editArea, className = "" }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const liveRef = useRef<Live>(null);
  const [width, setWidth] = useState(0);
  const [live, setLiveState] = useState<Live>(null);
  const hintId = useId();
  const setLive = (next: Live) => {
    liveRef.current = next;
    setLiveState(next);
  };

  const ratio = config.width / config.height;
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const availW = Math.max(0, stage.clientWidth - STAGE_PADDING * 2);
      const availH = Math.max(0, stage.clientHeight - STAGE_PADDING * 2);
      setWidth(Math.floor(Math.min(availW, availH * ratio)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [ratio]);

  // Render the in-progress gesture, so the photo follows the pointer in the real composition.
  const liveConfig = useMemo<CustomTemplateConfig>(() => {
    if (!live) return config;
    const target = live.target;
    if (target.kind === "area") return { ...config, area: live.rect };
    return { ...config, slots: config.slots.map((s) => (s.id === target.id ? { ...s, ...live.rect } : s)) };
  }, [config, live]);
  const template = useMemo(() => buildCustomTemplate(liveConfig), [liveConfig]);

  // Escape cancels a drag and puts the box back.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const g = gesture.current;
      if (e.key !== "Escape" || !g) return;
      e.preventDefault();
      gesture.current = null;
      setLive(null);
      if (g.el.hasPointerCapture(g.pointerId)) g.el.releasePointerCapture(g.pointerId);
      onAnnounce("Change cancelled");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onAnnounce]);

  const rectOf = (target: RectTarget): NormalizedRect | undefined =>
    target.kind === "area" ? config.area : config.slots.find((s) => s.id === target.id);

  const begin = (e: PointerEvent<HTMLElement>, target: RectTarget, handle: Handle | null) => {
    // Primary button only, one pointer at a time.
    if (e.button !== 0 || gesture.current || !boxRef.current) return;
    const start = rectOf(target);
    if (!start) return;
    // No preventDefault: the box must still take focus so arrow keys work after a click.
    e.stopPropagation();
    const box = boxRef.current.getBoundingClientRect();
    const others =
      target.kind === "slot" ? config.slots.filter((s) => s.id !== target.id) : [];
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      target,
      handle,
      pointerId: e.pointerId,
      el: e.currentTarget,
      start,
      px: e.clientX,
      py: e.clientY,
      boxW: box.width,
      boxH: box.height,
      targets: snapTargets(others),
      moved: false,
    };
    if (target.kind === "slot" && target.id !== selectedId) onSelect(target.id);
  };

  const move = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dxPx = e.clientX - g.px;
    const dyPx = e.clientY - g.py;
    if (!g.moved && Math.hypot(dxPx, dyPx) < 3) return;
    g.moved = true;
    const dx = dxPx / g.boxW;
    const dy = dyPx / g.boxH;
    const min = g.target.kind === "area" ? AREA_MIN : SLOT_MIN;
    const tol = { x: SNAP_PX / g.boxW, y: SNAP_PX / g.boxH };
    // Shift keeps the shape on corner handles; Alt turns snapping off.
    const lockRatio = e.shiftKey && g.handle?.length === 2 ? g.start.width / g.start.height : null;
    let rect = g.handle ? resizeRect(g.start, g.handle, dx, dy, min, lockRatio) : moveRect(g.start, dx, dy);
    let guides: Guides = { x: [], y: [] };
    if (!e.altKey && !lockRatio) {
      const snapped = g.handle ? snapResize(rect, g.handle, g.targets, tol, min) : snapMove(rect, g.targets, tol);
      rect = snapped.rect;
      guides = snapped.guides;
    }
    setLive({ target: g.target, rect, guides });
  };

  const end = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gesture.current = null;
    const current = liveRef.current;
    setLive(null);
    if (g.moved && current && sameTarget(current.target, g.target)) {
      onCommit(g.target, clampRect(current.rect, g.target.kind === "area" ? AREA_MIN.width : MIN_SLOT));
      const name = g.target.kind === "area" ? "Photo area" : `Photo slot ${config.slots.findIndex((s) => g.target.kind === "slot" && s.id === g.target.id) + 1}`;
      onAnnounce(`${name} ${g.handle ? "resized" : "moved"}`);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>, target: RectTarget, label: string) => {
    const rect = rectOf(target);
    if (!rect) return;
    const step = e.shiftKey ? 0.025 : 0.005;
    const arrows: Record<string, [number, number, string]> = {
      ArrowLeft: [-step, 0, "left"],
      ArrowRight: [step, 0, "right"],
      ArrowUp: [0, -step, "up"],
      ArrowDown: [0, step, "down"],
    };
    if (arrows[e.key]) {
      e.preventDefault();
      const [dx, dy, dir] = arrows[e.key];
      const min = target.kind === "area" ? AREA_MIN : SLOT_MIN;
      if (e.altKey) {
        // Alt + arrows resize from the bottom-right corner.
        const next = resizeRect(rect, "se", dx, dy, min);
        onCommit(target, clampRect(next, min.width));
        onAnnounce(`${label} ${dx > 0 || dy > 0 ? "larger" : "smaller"}`);
      } else {
        onCommit(target, clampRect(moveRect(rect, dx, dy), min.width));
        onAnnounce(`${label} moved ${dir}`);
      }
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && target.kind === "slot") {
      e.preventDefault();
      onDelete(target.id);
      return;
    }
    if (e.key === "Escape" && !gesture.current) {
      onSelect(null);
      e.currentTarget.blur();
    }
  };

  const deselect = (e: PointerEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t === e.currentTarget || t.tagName === "CANVAS" || t === boxRef.current) onSelect(null);
  };

  const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const transparent = hasTransparentOutput(template, settings.background);
  const area = liveConfig.area;
  const activeRect = live?.rect;

  const handlers = { onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end };

  return (
    <div ref={stageRef} onPointerDown={deselect} className={`bg-stage relative flex items-center justify-center rounded-[20px] ${className}`}>
      <p id={hintId} className="sr-only">
        Drag to move. Drag the handles to resize; hold Shift on a corner to keep the shape, Alt to turn off snapping. With the keyboard: arrow keys move, Alt plus arrow keys resize, Shift for bigger steps, Delete removes the slot.
      </p>
      {width > 0 && (
        <div className={`animate-fade-in relative rounded-[3px] shadow-print ${transparent ? "bg-checker" : "bg-surface"}`} style={{ width }}>
          <CompositionCanvas
            template={template}
            photos={photos}
            settings={settings}
            renderWidth={Math.round(width * dpr)}
            label={`Your design with ${config.slots.length} photo ${config.slots.length === 1 ? "slot" : "slots"}`}
            className="rounded-[3px]"
          />
          <div ref={boxRef} className="absolute inset-0" data-slot-overlay>
            {/* Composition area */}
            {editArea && (
              <button
                type="button"
                aria-label="Photo area"
                aria-describedby={hintId}
                data-area
                onPointerDown={(e) => begin(e, { kind: "area" }, null)}
                {...handlers}
                onKeyDown={(e) => onKeyDown(e, { kind: "area" }, "Photo area")}
                className="absolute z-20 cursor-grab touch-none rounded-[4px] bg-[#FF4FA3]/8 outline-2 outline-[#FF4FA3] outline-dashed select-none [-webkit-user-select:none] focus-visible:outline-solid active:cursor-grabbing"
                style={boxStyle(area)}
              >
                <span className="pointer-events-none absolute top-1.5 left-1.5 rounded-full bg-[#FF4FA3] px-2 py-0.5 text-[11px] font-bold text-white">Photo area</span>
                {HANDLES.map((h) => (
                  <ResizeHandle key={h} handle={h} tone="area" onPointerDown={(e) => begin(e, { kind: "area" }, h)} />
                ))}
              </button>
            )}

            {/* Photo slots */}
            {liveConfig.slots.map((slot, i) => {
              const selected = slot.id === selectedId && !editArea;
              const target: RectTarget = { kind: "slot", id: slot.id };
              const dragging = live && sameTarget(live.target, target);
              return (
                <button
                  key={slot.id}
                  type="button"
                  aria-label={`Photo slot ${i + 1}`}
                  aria-describedby={hintId}
                  aria-pressed={selected}
                  data-slot={slot.id}
                  tabIndex={editArea ? -1 : 0}
                  onPointerDown={(e) => begin(e, target, null)}
                  {...handlers}
                  onKeyDown={(e) => onKeyDown(e, target, `Photo slot ${i + 1}`)}
                  onFocus={() => !editArea && slot.id !== selectedId && onSelect(slot.id)}
                  className={`absolute touch-none select-none [-webkit-user-select:none] focus-visible:outline-none ${
                    editArea ? "pointer-events-none opacity-40" : "cursor-grab active:cursor-grabbing"
                  } ${selected ? "z-10" : ""}`}
                  style={boxStyle(slot)}
                >
                  <span
                    aria-hidden
                    className={`pointer-events-none absolute inset-0 rounded-[2px] ${
                      selected
                        ? "outline-2 outline-white [box-shadow:0_0_0_1px_rgb(36_35_42/0.55),inset_0_0_0_1px_rgb(36_35_42/0.35)]"
                        : "outline-[1.5px] outline-white/90 outline-dashed [box-shadow:0_0_0_1px_rgb(36_35_42/0.35)]"
                    }`}
                  />
                  <span
                    aria-hidden
                    className={`pointer-events-none absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded-full text-[12px] font-bold shadow-[0_1px_4px_rgb(36_35_42/0.35)] ${
                      selected ? "bg-plum text-white" : "bg-white text-ink"
                    }`}
                  >
                    {i + 1}
                  </span>
                  {dragging && activeRect && (
                    <span aria-hidden className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-white tabular-nums">
                      {Math.round(activeRect.width * config.width)} × {Math.round(activeRect.height * config.height)}
                    </span>
                  )}
                  {selected && HANDLES.map((h) => <ResizeHandle key={h} handle={h} tone="slot" onPointerDown={(e) => begin(e, target, h)} />)}
                </button>
              );
            })}

            {/* Snap guides */}
            {live?.guides.x.map((x) => (
              <span key={`gx-${x}`} aria-hidden className="pointer-events-none absolute inset-y-0 z-30 w-px bg-[#FF4FA3]" style={{ left: `${x * 100}%` }} />
            ))}
            {live?.guides.y.map((y) => (
              <span key={`gy-${y}`} aria-hidden className="pointer-events-none absolute inset-x-0 z-30 h-px bg-[#FF4FA3]" style={{ top: `${y * 100}%` }} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const boxStyle = (r: NormalizedRect) => ({
  left: `${r.x * 100}%`,
  top: `${r.y * 100}%`,
  width: `${r.width * 100}%`,
  height: `${r.height * 100}%`,
});

function ResizeHandle({ handle, tone, onPointerDown }: { handle: Handle; tone: "slot" | "area"; onPointerDown: (e: PointerEvent<HTMLElement>) => void }) {
  return (
    <span
      aria-hidden
      data-handle={handle}
      onPointerDown={onPointerDown}
      className={`absolute size-3 -translate-x-1/2 -translate-y-1/2 touch-none rounded-[3px] border-2 bg-white shadow-[0_1px_4px_rgb(36_35_42/0.4)] before:absolute before:-inset-2.5 before:content-[''] pointer-coarse:size-4 ${
        tone === "area" ? "border-[#FF4FA3]" : "border-plum"
      } ${HANDLE_POS[handle]}`}
    />
  );
}
