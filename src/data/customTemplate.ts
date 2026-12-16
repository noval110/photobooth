import type { CustomSlot, CustomSlotLayout, CustomTemplateConfig, CustomTemplateMode, NormalizedRect, PhotoTemplate } from "../types";
import { sameRects } from "../utils/rectGeometry";

/**
 * Custom ("bring your own design") templates.
 *
 * The editor produces a serialisable CustomTemplateConfig. `buildCustomTemplate`
 * turns it into a regular PhotoTemplate, so the camera, editor, renderer and
 * export handle it exactly like a built-in theme. All geometry is normalized (0–1).
 */

/** One custom template per session; it always has this id. */
export const CUSTOM_TEMPLATE_ID = "custom";
export const CUSTOM_PHOTO_COUNTS = [1, 2, 3, 4] as const;
export const MAX_CUSTOM_PHOTOS = 4;
/** Smallest slot edge, as a fraction of the design. */
export const MIN_SLOT = 0.04;
export const DEFAULT_AREA: NormalizedRect = { x: 0.08, y: 0.07, width: 0.84, height: 0.78 };
export const DEFAULT_GAP = 0.03;
export const MAX_GAP = 0.12;
export const NAME_MAX_LENGTH = 32;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number) => Math.round(v * 100000) / 100000;

/** Keeps a rect inside the design (0–1) and at least `min` wide/tall. */
export function clampRect(r: NormalizedRect, min = MIN_SLOT): NormalizedRect {
  const width = clamp(r.width, min, 1);
  const height = clamp(r.height, min, 1);
  return {
    x: round(clamp(r.x, 0, 1 - width)),
    y: round(clamp(r.y, 0, 1 - height)),
    width: round(width),
    height: round(height),
  };
}

/** "slot-N" with N one higher than any existing slot. */
export function nextSlotId(slots: { id: string }[]) {
  const max = slots.reduce((m, s) => Math.max(m, Number(/^slot-(\d+)$/.exec(s.id)?.[1] ?? 0)), 0);
  return `slot-${max + 1}`;
}

export function suggestedLayout(width: number, height: number): CustomSlotLayout {
  if (height / width >= 1.15) return "column";
  if (width / height >= 1.15) return "row";
  return "grid";
}

/**
 * Lays `count` slots out inside `area` (normalized) as a column, row or grid,
 * with `gap` (fraction of the design's shorter side) between them. Works in px
 * so gaps look even on non-square designs.
 */
export function arrangeSlots(
  count: number,
  area: NormalizedRect,
  layout: CustomSlotLayout,
  gap: number,
  W: number,
  H: number,
): NormalizedRect[] {
  const n = clamp(Math.round(count), 1, MAX_CUSTOM_PHOTOS);
  const cols = layout === "column" ? 1 : layout === "row" ? n : Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const g = gap * Math.min(W, H);
  const ax = area.x * W;
  const ay = area.y * H;
  const cellW = Math.max(1, (area.width * W - g * (cols - 1)) / cols);
  const cellH = Math.max(1, (area.height * H - g * (rows - 1)) / rows);
  return Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    // Centre a short last row (e.g. 3 photos in a 2×2 grid).
    const inRow = Math.min(cols, n - r * cols);
    const offset = ((cols - inRow) * (cellW + g)) / 2;
    return clampRect({
      x: (ax + offset + c * (cellW + g)) / W,
      y: (ay + r * (cellH + g)) / H,
      width: cellW / W,
      height: cellH / H,
    });
  });
}

const withIds = (rects: NormalizedRect[]): CustomSlot[] => rects.map((r, i) => ({ id: `slot-${i + 1}`, ...r }));

/** `count` slots arranged in the config's area/layout/gap. Existing slot ids are kept in order. */
export function arrangedSlots(config: CustomTemplateConfig, count = config.slots.length): CustomSlot[] {
  const rects = arrangeSlots(count, config.area, config.layout, config.gap, config.width, config.height);
  const out: CustomSlot[] = [];
  rects.forEach((r, i) => out.push({ id: config.slots[i]?.id ?? nextSlotId([...config.slots, ...out]), ...r }));
  return out;
}

/** True while the slots are still exactly an auto-arrangement (nothing moved by hand). */
export function isArranged(config: CustomTemplateConfig) {
  return sameRects(config.slots, arrangeSlots(config.slots.length, config.area, config.layout, config.gap, config.width, config.height));
}

/** Starting slots for a fresh upload: the detected transparent holes, or a sensible layout. */
export function initialSlots(W: number, H: number, holes: NormalizedRect[]) {
  const layout = suggestedLayout(W, H);
  if (holes.length) return { slots: withIds(holes.slice(0, MAX_CUSTOM_PHOTOS).map((h) => clampRect(h))), layout };
  const count = H / W >= 2.2 ? 4 : 2;
  return { slots: withIds(arrangeSlots(count, DEFAULT_AREA, layout, DEFAULT_GAP, W, H)), layout };
}

/** A new slot the same size as the last one, offset so it doesn't hide it. */
export function makeSlot(config: Pick<CustomTemplateConfig, "slots" | "width" | "height">): CustomSlot {
  const last = config.slots[config.slots.length - 1];
  const id = nextSlotId(config.slots);
  if (!last) {
    const short = Math.min(config.width, config.height) * 0.5;
    const w = short / config.width;
    const h = short / config.height;
    return { id, ...clampRect({ x: 0.5 - w / 2, y: 0.5 - h / 2, width: w, height: h }) };
  }
  const nudge = 0.05;
  let x = last.x + nudge;
  let y = last.y + nudge;
  if (x + last.width > 1) x = last.x - nudge;
  if (y + last.height > 1) y = last.y - nudge;
  return { id, ...clampRect({ x, y, width: last.width, height: last.height }) };
}

/** Adds or removes slots (from the end) until there are `count`. */
export function resizeSlotList(config: CustomTemplateConfig, count: number): CustomSlot[] {
  const n = clamp(count, 1, MAX_CUSTOM_PHOTOS);
  let slots = config.slots.slice(0, n);
  while (slots.length < n) slots = [...slots, makeSlot({ ...config, slots })];
  return slots;
}

export function moveSlot(slots: CustomSlot[], index: number, direction: -1 | 1): CustomSlot[] {
  const j = index + direction;
  if (index < 0 || j < 0 || j >= slots.length) return slots;
  const next = [...slots];
  [next[index], next[j]] = [next[j], next[index]];
  return next;
}

/** Caption band along the bottom of the design (only drawn if the user types a caption). */
function captionArea(W: number, H: number) {
  const area = { x: 0.06, y: 0.9, width: 0.88, height: 0.075 };
  const fontSize = Math.max(14, Math.round(Math.min(area.height * H * 0.72, W * 0.07)));
  return { area, fontSize, minFontSize: Math.max(10, Math.round(fontSize * 0.45)), maxLines: 1 };
}

/** A custom config as a regular PhotoTemplate (what the renderer, camera and editor consume). */
export function buildCustomTemplate(config: CustomTemplateConfig): PhotoTemplate {
  const W = config.width;
  const H = config.height;
  return {
    id: CUSTOM_TEMPLATE_ID,
    name: config.name.trim() || "My template",
    category: "custom",
    description: "Your own uploaded design.",
    width: W,
    height: H,
    photoCount: config.slots.length,
    background: config.tone,
    backgroundColor: config.tone,
    slots: config.slots.map((s) => ({ id: s.id, x: s.x, y: s.y, width: s.width, height: s.height })),
    photo: { radius: 0 },
    decorations: [],
    text: captionArea(W, H),
    defaults: { text: "", font: "jakarta", align: "center" },
    tags: [],
    card: { stage: "#E4DDF3", accent: "#594A83" },
    design: { imageId: config.imageId, mode: config.mode, transparent: config.transparent },
  };
}

/** Template name from a file name: "summer-party_final.png" → "Summer party final". */
export function nameFromFile(fileName: string) {
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const name = base ? base[0].toUpperCase() + base.slice(1) : "My template";
  return name.slice(0, NAME_MAX_LENGTH).trim();
}

export const MODE_LABEL: Record<CustomTemplateMode, string> = {
  frame: "Transparent frame",
  background: "Background",
};

// ---------------------------------------------------------------------------
// Checks shown before the template is used
// ---------------------------------------------------------------------------

export type SlotIssue = { tone: "warning" | "info"; message: string };

function overlap(a: NormalizedRect, b: NormalizedRect) {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? (w * h) / Math.min(a.width * a.height, b.width * b.height) : 0;
}

/**
 * Non-blocking checks. `visibility(rect)` returns how much of a rect the design
 * leaves see-through (0–1); it's only meaningful in frame mode.
 */
export function slotIssues(config: CustomTemplateConfig, visibility?: (rect: NormalizedRect) => number): SlotIssue[] {
  const issues: SlotIssue[] = [];
  const { slots } = config;
  if (config.mode === "frame" && !config.transparent) {
    issues.push({
      tone: "warning",
      message: "Your design has no transparent areas, so photos behind it won't show. Switch to Background mode.",
    });
  } else if (config.mode === "frame" && visibility) {
    slots.forEach((s, i) => {
      if (visibility(s) < 0.2) {
        issues.push({
          tone: "warning",
          message: `Photo ${i + 1} sits under a solid part of your design, so it will be hidden. Move it over a transparent area.`,
        });
      }
    });
  }
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      if (overlap(slots[i], slots[j]) > 0.04) {
        issues.push({ tone: "info", message: `Photos ${i + 1} and ${j + 1} overlap. Photo ${j + 1} is drawn on top.` });
      }
    }
  }
  const short = Math.min(config.width, config.height);
  slots.forEach((s, i) => {
    if (Math.min(s.width * config.width, s.height * config.height) < short * 0.12) {
      issues.push({ tone: "info", message: `Photo ${i + 1} is very small. Faces may be hard to see.` });
    }
  });
  return issues;
}

// ---------------------------------------------------------------------------
// Session restore (configs are stored without their image)
// ---------------------------------------------------------------------------

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const isRect = (r: unknown): r is NormalizedRect =>
  !!r && typeof r === "object" && ["x", "y", "width", "height"].every((k) => finite((r as Record<string, unknown>)[k]));

/** Validates a config restored from sessionStorage. The image never survives a reload, so `imageId` is cleared. */
export function sanitizeCustomConfig(value: unknown): CustomTemplateConfig | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<CustomTemplateConfig>;
  if (!finite(v.width) || !finite(v.height) || v.width < 1 || v.height < 1) return null;
  if (!Array.isArray(v.slots)) return null;
  const slots = v.slots
    .filter((s): s is CustomSlot => isRect(s) && typeof (s as CustomSlot).id === "string")
    .slice(0, MAX_CUSTOM_PHOTOS)
    .map((s) => ({ id: s.id, ...clampRect(s) }));
  if (!slots.length) return null;
  return {
    imageId: "",
    name: typeof v.name === "string" ? v.name.slice(0, NAME_MAX_LENGTH) : "My template",
    fileName: typeof v.fileName === "string" ? v.fileName : "",
    width: Math.round(v.width),
    height: Math.round(v.height),
    mode: v.mode === "frame" ? "frame" : "background",
    transparent: !!v.transparent,
    tone: typeof v.tone === "string" && /^#[0-9a-f]{6}$/i.test(v.tone) ? v.tone : "#FFFFFF",
    slots,
    area: isRect(v.area) ? clampRect(v.area, 0.1) : DEFAULT_AREA,
    layout: v.layout === "row" || v.layout === "grid" ? v.layout : "column",
    gap: finite(v.gap) ? clamp(v.gap, 0, MAX_GAP) : DEFAULT_GAP,
  };
}
