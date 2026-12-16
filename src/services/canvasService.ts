import { getFilter, getFont } from "../data/editorOptions";
import { stickerBox } from "../data/stickers";
import { getDesignSource } from "./customTemplateStore";
import { getStickerImage, preloadStickers } from "./stickerStore";

// Re-exported so callers (and tests) share the renderer's image cache.
export { preloadStickers };
import type {
  BackgroundValue,
  Decoration,
  EditorSettings,
  ExportFormat,
  FontId,
  PhotoSlot,
  PhotoTemplate,
  PlacedSticker,
  TemplateBackground,
  TextAlign,
  TextEffect,
} from "../types";
import {
  canvasToBlob,
  coverCrop,
  formatStampDate,
  formatFilmStamp,
  inkFor,
  roundRectPath,
  sourceSize,
} from "../utils/imageUtils";

export type RenderInput = {
  template: PhotoTemplate;
  /** Decoded photos, one per slot. `null` draws an empty slot. */
  photos: (CanvasImageSource | null)[];
  settings: EditorSettings;
  date?: Date;
};

export type RenderOptions = {
  /** Multiplier from template base px to output px. */
  scale: number;
  /** JPEG has no alpha: paint a solid background when the design is transparent. */
  opaque?: boolean;
};

const JPEG_FALLBACK_BACKGROUND = "#FFFFFF";
const EMPTY_SLOT_COLOR = "rgba(136, 117, 199, 0.18)";
/** Largest edge we allow for an exported canvas. Keeps memory and encode time sane. */
const MAX_EXPORT_EDGE = 4800;
const MIN_EXPORT_SCALE = 2;

export const canvasFilterSupported =
  typeof CanvasRenderingContext2D !== "undefined" && "filter" in CanvasRenderingContext2D.prototype;

/**
 * The fill for the current settings, or `null` for a transparent design.
 * For uploaded designs, "template" means "as designed": no extra fill, so the
 * design's own transparent areas stay transparent in PNG exports.
 */
export function resolveBackground(template: PhotoTemplate, background: BackgroundValue): TemplateBackground | null {
  if (background === "transparent") return null;
  if (background === "template") return template.design ? null : template.background;
  return background;
}

/** Whether the exported PNG can contain transparent pixels (shown on a checkerboard). */
export function hasTransparentOutput(template: PhotoTemplate, background: BackgroundValue) {
  return resolveBackground(template, background) === null && (!template.design || template.design.transparent);
}

/** Text ink used for "auto" colours: contrasts with the background (dark ink on transparent). */
export function autoInk(template: PhotoTemplate, background: BackgroundValue) {
  if (background === "transparent") return "#24232A";
  if (background === "template") return template.ink ?? inkFor(template.backgroundColor);
  return inkFor(background);
}

/** CSS equivalent of a template background (for swatches). */
export function cssBackground(bg: TemplateBackground): string {
  if (typeof bg === "string") return bg;
  const stops = bg.stops.map(([o, c]) => `${c} ${Math.round(o * 100)}%`).join(", ");
  return bg.type === "linear"
    ? `linear-gradient(${bg.angle}deg, ${stops})`
    : `radial-gradient(circle at ${bg.x * 100}% ${bg.y * 100}%, ${stops})`;
}

function fontString(fontId: FontId, size: number, weightOverride?: number) {
  const font = getFont(fontId);
  return `${weightOverride ?? font.weight} ${size}px "${font.family}"`;
}

/** Makes sure every font a render needs is downloaded, otherwise canvas silently falls back. */
export async function ensureFontsLoaded(template: PhotoTemplate, settings: EditorSettings) {
  if (typeof document === "undefined" || !document.fonts) return;
  const specs = new Set<string>([fontString(settings.text.font, 40)]);
  for (const d of template.decorations) {
    if (d.kind === "label") specs.add(fontString(d.font, 20, d.weight));
    if (d.kind === "burst" && d.text) specs.add(fontString(d.font ?? "comic", 20));
  }
  await Promise.all([...specs].map((spec) => document.fonts.load(spec).catch(() => [] as FontFace[])));
}

/**
 * Picks an output scale so that each photo is drawn at (close to) the camera's
 * native resolution instead of being upscaled, capped to a safe canvas size.
 */
export function computeExportScale(template: PhotoTemplate, photos: { width: number; height: number }[]) {
  const maxScale = MAX_EXPORT_EDGE / Math.max(template.width, template.height);
  // Uploaded designs export at their own pixel size, so the frame is never upscaled.
  if (template.design) return Math.min(1, maxScale);
  let needed = MIN_EXPORT_SCALE;
  template.slots.forEach((slot, i) => {
    const photo = photos[i];
    if (!photo || !photo.width) return;
    const destW = slot.width * template.width;
    const destH = slot.height * template.height;
    const crop = coverCrop(photo.width, photo.height, destW, destH);
    needed = Math.max(needed, crop.sw / destW);
  });
  return Math.min(needed, maxScale);
}

export function outputSize(template: PhotoTemplate, scale: number) {
  return { width: Math.round(template.width * scale), height: Math.round(template.height * scale) };
}

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

export function renderComposition(canvas: HTMLCanvasElement, input: RenderInput, options: RenderOptions) {
  const { template, photos, settings } = input;
  const size = outputSize(template, options.scale);
  if (canvas.width !== size.width) canvas.width = size.width;
  if (canvas.height !== size.height) canvas.height = size.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  // Work in template base units from here on.
  ctx.scale(size.width / template.width, size.height / template.height);

  // 1. Background
  const background = resolveBackground(template, settings.background);
  const fill = background ?? (options.opaque ? JPEG_FALLBACK_BACKGROUND : null);
  if (fill) paintBackground(ctx, template, fill);
  const ink = settings.background === "transparent" && options.opaque ? "#24232A" : autoInk(template, settings.background);

  const date = input.date ?? new Date();
  const back = template.decorations.filter((d) => d.layer === "back");
  const front = template.decorations.filter((d) => d.layer !== "back");
  // Uploaded artwork: the preview copy for small renders, full resolution for exports.
  const design = template.design ? getDesignSource(template.design.imageId, size.width) : null;

  // 2. Uploaded design in background mode sits under the photos.
  if (design && template.design?.mode === "background") drawDesign(ctx, template, design);

  // Decorations that sit behind the photos (patterns, sprockets…)
  for (const d of back) drawDecoration(ctx, template, d, ink, date);

  // 3–4. Frames, photos, filters, borders
  const filter = getFilter(settings.filter);
  template.slots.forEach((slot, index) => drawSlot(ctx, template, slot, photos[index] ?? null, filter));

  // 4b. Uploaded design in frame mode goes over the photos; they show through its transparent areas.
  if (design && template.design?.mode === "frame") drawDesign(ctx, template, design);

  // 5. Stickers and labels on top
  for (const d of front) drawDecoration(ctx, template, d, ink, date);

  // 6. Custom caption
  const raw = settings.text.content.trim();
  if (raw) {
    const text = template.text.uppercase ? raw.toUpperCase() : raw;
    const color = settings.text.color === "auto" ? ink : settings.text.color;
    drawFittedText(ctx, template, text, settings.text.font, settings.text.align, color);
  }

  // 7. Character stickers, bottom → top
  drawStickers(ctx, template, settings.stickers);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/**
 * Draws placed stickers. `ctx` must already be scaled to template base units.
 * Shared by the editor preview and the export, so both match exactly.
 * Stickers whose image isn't decoded yet are skipped (export preloads them first).
 */
export function drawStickers(ctx: CanvasRenderingContext2D, template: PhotoTemplate, stickers: PlacedSticker[] | undefined) {
  if (!stickers?.length) return;
  for (const sticker of stickers) {
    const loaded = getStickerImage(sticker.assetId);
    if (!loaded) continue;
    const box = stickerBox(template, sticker, loaded.asset);
    ctx.save();
    ctx.filter = "none";
    ctx.globalAlpha = 1;
    ctx.shadowColor = "transparent";
    ctx.translate(box.cx, box.cy);
    ctx.rotate((sticker.rotation * Math.PI) / 180);
    if (sticker.flip) ctx.scale(-1, 1);
    ctx.drawImage(loaded.img, -box.w / 2, -box.h / 2, box.w, box.h);
    ctx.restore();
  }
}

/** Draws an uploaded design over the whole canvas, unfiltered, keeping its alpha. */
function drawDesign(ctx: CanvasRenderingContext2D, template: PhotoTemplate, source: CanvasImageSource) {
  ctx.save();
  ctx.filter = "none";
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.shadowColor = "transparent";
  ctx.drawImage(source, 0, 0, template.width, template.height);
  ctx.restore();
}

function paintBackground(ctx: CanvasRenderingContext2D, template: PhotoTemplate, bg: TemplateBackground) {
  const W = template.width;
  const H = template.height;
  if (typeof bg === "string") {
    ctx.fillStyle = bg;
  } else if (bg.type === "linear") {
    // CSS angle semantics: 180deg = top → bottom.
    const a = (bg.angle * Math.PI) / 180;
    const dx = Math.sin(a);
    const dy = -Math.cos(a);
    const half = (Math.abs(W * dx) + Math.abs(H * dy)) / 2;
    const g = ctx.createLinearGradient(W / 2 - dx * half, H / 2 - dy * half, W / 2 + dx * half, H / 2 + dy * half);
    bg.stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
  } else {
    const g = ctx.createRadialGradient(bg.x * W, bg.y * H, 0, bg.x * W, bg.y * H, bg.radius * Math.max(W, H));
    bg.stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, W, H);
}

/** Device-pixel size of one base unit, for shadow values that ignore the transform. */
const unit = (ctx: CanvasRenderingContext2D) => ctx.getTransform().a;

function slotPath(ctx: CanvasRenderingContext2D, slot: PhotoSlot, x: number, y: number, w: number, h: number, radius: number) {
  if (slot.clip) {
    ctx.beginPath();
    slot.clip.forEach(([cx, cy], i) => (i ? ctx.lineTo(x + cx * w, y + cy * h) : ctx.moveTo(x + cx * w, y + cy * h)));
    ctx.closePath();
  } else {
    roundRectPath(ctx, x, y, w, h, radius);
  }
}

function drawSlot(
  ctx: CanvasRenderingContext2D,
  template: PhotoTemplate,
  slot: PhotoSlot,
  photo: CanvasImageSource | null,
  filter: ReturnType<typeof getFilter>,
) {
  const x = slot.x * template.width;
  const y = slot.y * template.height;
  const w = slot.width * template.width;
  const h = slot.height * template.height;
  const style = template.photo;

  ctx.save();
  if (slot.rotate) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate((slot.rotate * Math.PI) / 180);
    ctx.translate(-(x + w / 2), -(y + h / 2));
  }

  if (template.frame) drawFrame(ctx, template.frame, x, y, w, h);

  if (style.offsetShadow) {
    ctx.save();
    ctx.translate(style.offsetShadow.x, style.offsetShadow.y);
    ctx.fillStyle = style.offsetShadow.color;
    slotPath(ctx, slot, x, y, w, h, style.radius);
    ctx.fill();
    ctx.restore();
  }

  // Soft drop shadow under the photo itself.
  if (style.shadow) {
    ctx.save();
    ctx.shadowColor = "rgba(36, 35, 42, 0.18)";
    ctx.shadowBlur = 18 * unit(ctx);
    ctx.shadowOffsetY = 6 * unit(ctx);
    ctx.fillStyle = style.border?.color ?? "#FFFFFF";
    slotPath(ctx, slot, x, y, w, h, style.radius);
    ctx.fill();
    ctx.restore();
  }

  // Photo, cropped like CSS object-fit: cover
  ctx.save();
  slotPath(ctx, slot, x, y, w, h, style.radius);
  ctx.clip();
  if (photo) {
    const src = sourceSize(photo);
    const crop = coverCrop(src.width, src.height, w, h);
    if (canvasFilterSupported) ctx.filter = filter.css;
    ctx.drawImage(photo, crop.sx, crop.sy, crop.sw, crop.sh, x, y, w, h);
    if (canvasFilterSupported) ctx.filter = "none";
    if (filter.overlay) {
      ctx.globalAlpha = filter.overlay.alpha;
      ctx.fillStyle = filter.overlay.color;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    }
  } else {
    ctx.fillStyle = EMPTY_SLOT_COLOR;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();

  // Border (optionally glowing), drawn centred on the photo edge.
  if (style.border) {
    const color = slot.borderColor ?? style.border.color;
    ctx.save();
    ctx.lineWidth = style.border.width;
    ctx.lineJoin = slot.clip ? "miter" : "round";
    ctx.strokeStyle = color;
    slotPath(ctx, slot, x, y, w, h, style.radius);
    if (style.glow) {
      ctx.shadowColor = slot.borderColor ?? style.glow.color;
      ctx.shadowBlur = style.glow.blur * unit(ctx);
      ctx.stroke();
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  frame: NonNullable<PhotoTemplate["frame"]>,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  if (frame.shadow) {
    ctx.shadowColor = "rgba(36, 35, 42, 0.16)";
    ctx.shadowBlur = 16 * unit(ctx);
    ctx.shadowOffsetY = 5 * unit(ctx);
  }
  ctx.fillStyle = frame.color;
  roundRectPath(ctx, x - frame.padding, y - frame.padding, w + frame.padding * 2, h + frame.padding + frame.bottomPadding, frame.radius);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Decorations
// ---------------------------------------------------------------------------

/** Tiny deterministic PRNG so pattern "stars" are identical in preview and export. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function starPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number, points: number, jagged = 0) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer * (jagged && i % 4 === 0 ? 1 - jagged : 1) : inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function withRotation(ctx: CanvasRenderingContext2D, cx: number, cy: number, deg: number | undefined, draw: () => void) {
  ctx.save();
  if (deg) {
    ctx.translate(cx, cy);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }
  draw();
  ctx.restore();
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
  }
}

/** Fills text with an optional hard shadow, outline stroke and glow. */
function paintText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, effect?: TextEffect) {
  if (effect?.shadow) {
    ctx.save();
    ctx.fillStyle = effect.shadow.color;
    if (effect.stroke) {
      ctx.lineWidth = effect.stroke.width;
      ctx.lineJoin = "round";
      ctx.strokeStyle = effect.shadow.color;
      ctx.strokeText(text, x + effect.shadow.x, y + effect.shadow.y);
    }
    ctx.fillText(text, x + effect.shadow.x, y + effect.shadow.y);
    ctx.restore();
  }
  if (effect?.stroke) {
    ctx.save();
    ctx.lineWidth = effect.stroke.width;
    ctx.lineJoin = "round";
    ctx.strokeStyle = effect.stroke.color;
    ctx.strokeText(text, x, y);
    ctx.restore();
  }
  if (effect?.gradient && effect.gradient.length > 1) {
    // Vertical gradient across the em box (chrome lettering).
    const size = parseFloat(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1] ?? "40");
    const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
    const stops = effect.gradient;
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = color;
  }
  if (effect?.glow) {
    ctx.save();
    ctx.shadowColor = effect.glow.color;
    ctx.shadowBlur = effect.glow.blur * unit(ctx);
    ctx.fillText(text, x, y);
    ctx.fillText(text, x, y);
    ctx.restore();
  }
  ctx.fillText(text, x, y);
}

function drawPattern(ctx: CanvasRenderingContext2D, template: PhotoTemplate, d: Extract<Decoration, { kind: "pattern" }>) {
  const W = template.width;
  const H = template.height;
  const area = d.area ?? { x: 0, y: 0, width: 1, height: 1 };
  const ax = area.x * W;
  const ay = area.y * H;
  const aw = area.width * W;
  const ah = area.height * H;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ax, ay, aw, ah);
  ctx.clip();
  ctx.fillStyle = d.color;
  ctx.strokeStyle = d.color;
  const s = d.spacing;
  switch (d.pattern) {
    case "halftone": {
      const r = d.size ?? s / 5;
      for (let row = 0, yy = ay; yy <= ay + ah + s; row++, yy += s * 0.866) {
        for (let xx = ax + (row % 2 ? s / 2 : 0); xx <= ax + aw + s; xx += s) {
          ctx.beginPath();
          ctx.arc(xx, yy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case "grid":
      ctx.lineWidth = d.size ?? 1.5;
      ctx.beginPath();
      for (let xx = ax; xx <= ax + aw; xx += s) {
        ctx.moveTo(xx, ay);
        ctx.lineTo(xx, ay + ah);
      }
      for (let yy = ay; yy <= ay + ah; yy += s) {
        ctx.moveTo(ax, yy);
        ctx.lineTo(ax + aw, yy);
      }
      ctx.stroke();
      break;
    case "ruled":
      ctx.lineWidth = d.size ?? 1.5;
      ctx.beginPath();
      // Offset by half a line so ruling never lands on slot edges.
      for (let yy = ay + s / 2; yy <= ay + ah; yy += s) {
        ctx.moveTo(ax, yy);
        ctx.lineTo(ax + aw, yy);
      }
      ctx.stroke();
      break;
    case "scanlines":
      for (let yy = ay; yy <= ay + ah; yy += s) ctx.fillRect(ax, yy, aw, d.size ?? 1);
      break;
    case "rays": {
      const cx = ax + aw / 2;
      const cy = ay + ah / 2;
      const R = Math.hypot(aw, ah);
      const step = (s * Math.PI) / 180;
      for (let a = 0; a < Math.PI * 2; a += step * 2) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        ctx.lineTo(cx + Math.cos(a + step) * R, cy + Math.sin(a + step) * R);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case "web": {
      // Abstract web motif: spokes plus sagging rings. `spacing` = spokes, `size` = rings.
      const cx = ax + aw / 2;
      const cy = ay + ah / 2;
      const R = Math.hypot(aw, ah) / 2;
      const spokes = Math.max(6, Math.round(s));
      const rings = Math.max(3, Math.round(d.size ?? 7));
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      }
      for (let r = 1; r <= rings; r++) {
        const rr = (R / rings) * r;
        for (let i = 0; i < spokes; i++) {
          const a1 = (i / spokes) * Math.PI * 2;
          const a2 = ((i + 1) / spokes) * Math.PI * 2;
          const am = (a1 + a2) / 2;
          ctx.moveTo(cx + Math.cos(a1) * rr, cy + Math.sin(a1) * rr);
          ctx.quadraticCurveTo(cx + Math.cos(am) * rr * 0.82, cy + Math.sin(am) * rr * 0.82, cx + Math.cos(a2) * rr, cy + Math.sin(a2) * rr);
        }
      }
      ctx.stroke();
      break;
    }
    case "confetti": {
      const rand = seeded(Math.round(aw * 3 + ah * 5 + s));
      const colors = d.colors ?? [d.color];
      const count = Math.round((aw * ah) / (s * s));
      const len = d.size ?? 10;
      for (let i = 0; i < count; i++) {
        ctx.save();
        ctx.translate(ax + rand() * aw, ay + rand() * ah);
        ctx.rotate(rand() * Math.PI);
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
        if (rand() > 0.6) {
          ctx.beginPath();
          ctx.arc(0, 0, len * 0.32, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-len / 2, -len * 0.18, len, len * 0.36);
        }
        ctx.restore();
      }
      break;
    }
    case "grain": {
      const rand = seeded(Math.round(aw + ah * 3 + s));
      const count = Math.round((aw * ah) / (s * s));
      const g = d.size ?? 1.4;
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = rand() > 0.5 ? "#000000" : "#FFFFFF";
        ctx.fillRect(ax + rand() * aw, ay + rand() * ah, g, g);
      }
      break;
    }
    case "checker":
      for (let row = 0, yy = ay; yy < ay + ah; row++, yy += s) {
        for (let xx = ax + (row % 2) * s; xx < ax + aw; xx += s * 2) ctx.fillRect(xx, yy, s, s);
      }
      break;
    case "stripes": {
      ctx.lineWidth = d.size ?? s / 2;
      ctx.beginPath();
      for (let k = -ah; k < aw + ah; k += s) {
        ctx.moveTo(ax + k, ay + ah);
        ctx.lineTo(ax + k + ah, ay);
      }
      ctx.stroke();
      break;
    }
    case "waves": {
      const amp = d.size ?? 10;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (let yy = ay + s / 2, row = 0; yy < ay + ah; yy += s, row++) {
        ctx.beginPath();
        for (let xx = ax; xx <= ax + aw; xx += 6) {
          const yv = yy + Math.sin((xx / 60) * Math.PI + row) * amp;
          if (xx === ax) ctx.moveTo(xx, yv);
          else ctx.lineTo(xx, yv);
        }
        ctx.stroke();
      }
      break;
    }
    case "scratches": {
      const rand = seeded(Math.round(aw * 11 + ah + s));
      const count = Math.round(aw / s);
      ctx.lineWidth = d.size ?? 1;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const xx = ax + rand() * aw;
        const y0 = ay + rand() * ah * 0.6;
        ctx.moveTo(xx, y0);
        ctx.lineTo(xx + (rand() - 0.5) * 6, y0 + ah * (0.2 + rand() * 0.5));
      }
      ctx.stroke();
      break;
    }
    case "stars": {
      const rand = seeded(Math.round(aw * 7 + ah * 13 + s));
      const count = Math.round((aw * ah) / (s * s));
      const r = d.size ?? 1.5;
      for (let i = 0; i < count; i++) {
        const xx = ax + rand() * aw;
        const yy = ay + rand() * ah;
        const rr = r * (0.5 + rand());
        ctx.beginPath();
        ctx.arc(xx, yy, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

const PIXEL_HEART = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];

function drawDecoration(ctx: CanvasRenderingContext2D, template: PhotoTemplate, d: Decoration, ink: string, date: Date) {
  const W = template.width;
  const H = template.height;
  ctx.save();
  if (d.opacity !== undefined) ctx.globalAlpha = d.opacity;
  switch (d.kind) {
    case "pattern":
      drawPattern(ctx, template, d);
      break;
    case "sparkle": {
      const cx = d.x * W;
      const cy = d.y * H;
      const r = d.size / 2;
      const k = r * 0.18;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx + k, cy - k, cx + r, cy);
      ctx.quadraticCurveTo(cx + k, cy + k, cx, cy + r);
      ctx.quadraticCurveTo(cx - k, cy + k, cx - r, cy);
      ctx.quadraticCurveTo(cx - k, cy - k, cx, cy - r);
      ctx.fill();
      break;
    }
    case "star": {
      const cx = d.x * W;
      const cy = d.y * H;
      const points = d.points ?? 5;
      withRotation(ctx, cx, cy, d.rotate, () => {
        starPath(ctx, cx, cy, d.size / 2, (d.size / 2) * (points === 4 ? 0.32 : 0.45), points);
        ctx.fillStyle = d.color;
        ctx.fill();
        if (d.stroke) {
          ctx.lineWidth = 2.5;
          ctx.lineJoin = "round";
          ctx.strokeStyle = d.stroke;
          ctx.stroke();
        }
      });
      break;
    }
    case "heart": {
      const s = d.size;
      const cx = d.x * W;
      const cy = d.y * H;
      withRotation(ctx, cx, cy, d.rotate, () => {
        const top = cy - s * 0.42;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.moveTo(cx, top + s * 0.28);
        ctx.bezierCurveTo(cx, top, cx - s * 0.5, top, cx - s * 0.5, top + s * 0.3);
        ctx.bezierCurveTo(cx - s * 0.5, top + s * 0.58, cx, top + s * 0.72, cx, top + s * 0.9);
        ctx.bezierCurveTo(cx, top + s * 0.72, cx + s * 0.5, top + s * 0.58, cx + s * 0.5, top + s * 0.3);
        ctx.bezierCurveTo(cx + s * 0.5, top, cx, top, cx, top + s * 0.28);
        ctx.fill();
      });
      break;
    }
    case "dot":
      ctx.fillStyle = d.color;
      if (d.glow) {
        ctx.shadowColor = d.color;
        ctx.shadowBlur = d.glow * unit(ctx);
      }
      ctx.beginPath();
      ctx.arc(d.x * W, d.y * H, d.size, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "line":
      ctx.strokeStyle = d.color;
      ctx.lineWidth = d.width;
      ctx.lineCap = "round";
      if (d.dash) ctx.setLineDash(d.dash);
      ctx.beginPath();
      ctx.moveTo(d.x1 * W, d.y1 * H);
      ctx.lineTo(d.x2 * W, d.y2 * H);
      ctx.stroke();
      break;
    case "rect": {
      const cx = d.x * W;
      const cy = d.y * H;
      withRotation(ctx, cx, cy, d.rotate, () => {
        roundRectPath(ctx, cx - d.w / 2, cy - d.h / 2, d.w, d.h, d.radius ?? 0);
        const grad = d.gradient;
        if (grad && grad.length > 1) {
          const g = ctx.createLinearGradient(cx - d.w / 2, 0, cx + d.w / 2, 0);
          grad.forEach((c, i) => g.addColorStop(i / (grad.length - 1), c));
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = d.color;
        }
        ctx.fill();
        if (d.stroke) {
          ctx.lineWidth = d.stroke.width;
          ctx.strokeStyle = d.stroke.color;
          ctx.stroke();
        }
      });
      break;
    }
    case "polygon":
      ctx.beginPath();
      d.points.forEach(([x, y], i) => (i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H)));
      ctx.closePath();
      if (d.stroke) {
        ctx.lineWidth = d.stroke.width * 2;
        ctx.lineJoin = "round";
        ctx.strokeStyle = d.stroke.color;
        ctx.stroke();
      }
      ctx.fillStyle = d.color;
      ctx.fill();
      break;
    case "burst": {
      const cx = d.x * W;
      const cy = d.y * H;
      withRotation(ctx, cx, cy, d.rotate, () => {
        starPath(ctx, cx, cy, d.size / 2, d.size * 0.33, d.spikes, 0.16);
        if (d.stroke) {
          ctx.lineWidth = d.stroke.width * 2;
          ctx.lineJoin = "miter";
          ctx.strokeStyle = d.stroke.color;
          ctx.stroke();
        }
        ctx.fillStyle = d.color;
        ctx.fill();
        if (d.text) {
          ctx.font = fontString(d.font ?? "comic", d.textSize ?? d.size * 0.3);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          setLetterSpacing(ctx, 1);
          paintText(ctx, d.text, cx, cy + (d.textSize ?? 0) * 0.04, d.textColor ?? "#111111", {
            stroke: { color: "#111111", width: Math.max(3, (d.textSize ?? 40) * 0.08) },
          });
        }
      });
      break;
    }
    case "bubble": {
      const x = d.x * W;
      const y = d.y * H;
      const w = d.w * W;
      const h = d.h * H;
      const tx = d.tail.x * W;
      const ty = d.tail.y * H;
      // Tail base sits on whichever edge faces the tail point.
      const baseY = ty < y ? y : y + h;
      const baseX = Math.min(Math.max(tx, x + w * 0.2), x + w * 0.8);
      const tail = () => {
        ctx.beginPath();
        ctx.moveTo(baseX - 28, baseY);
        ctx.lineTo(tx, ty);
        ctx.lineTo(baseX + 22, baseY);
        ctx.closePath();
      };
      const body = () => roundRectPath(ctx, x, y, w, h, Math.min(h / 2, 60));
      if (d.stroke) {
        ctx.lineWidth = d.stroke.width * 2;
        ctx.lineJoin = "round";
        ctx.strokeStyle = d.stroke.color;
        body();
        ctx.stroke();
        tail();
        ctx.stroke();
      }
      ctx.fillStyle = d.color;
      body();
      ctx.fill();
      tail();
      ctx.fill();
      break;
    }
    case "sprockets": {
      const step = ((d.y2 - d.y1) * H) / Math.max(1, d.count - 1);
      ctx.fillStyle = d.color;
      for (let i = 0; i < d.count; i++) {
        roundRectPath(ctx, d.x * W - d.w / 2, d.y1 * H + i * step - d.h / 2, d.w, d.h, d.radius);
        ctx.fill();
      }
      break;
    }
    case "pixelHeart": {
      const cell = d.size / 7;
      const ox = d.x * W - d.size / 2;
      const oy = d.y * H - cell * 3;
      ctx.fillStyle = d.color;
      PIXEL_HEART.forEach((row, r) =>
        [...row].forEach((c, col) => {
          if (c === "X") ctx.fillRect(ox + col * cell, oy + r * cell, cell + 0.3, cell + 0.3);
        }),
      );
      break;
    }
    case "flower": {
      const cx = d.x * W;
      const cy = d.y * H;
      const r = d.size / 2;
      withRotation(ctx, cx, cy, d.rotate, () => {
        ctx.fillStyle = d.color;
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(a) * r * 0.52, cy + Math.sin(a) * r * 0.52, r * 0.42, r * 0.5, a + Math.PI / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = d.center ?? "#FFE08A";
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.26, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    case "balloon": {
      const cx = d.x * W;
      const cy = d.y * H;
      const r = d.size / 2;
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 1.2);
      ctx.bezierCurveTo(cx - r * 0.4, cy + r * 1.8, cx + r * 0.4, cy + r * 2.3, cx, cy + r * 3);
      ctx.stroke();
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.86, r * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.12, cy + r * 1.2);
      ctx.lineTo(cx + r * 0.12, cy + r * 1.2);
      ctx.lineTo(cx, cy + r * 1.02);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.32, cy - r * 0.4, r * 0.14, r * 0.26, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "bunting": {
      const x1 = d.x1 * W;
      const y1 = d.y1 * H;
      const x2 = d.x2 * W;
      const y2 = d.y2 * H;
      const sag = Math.abs(x2 - x1) * 0.06;
      const at = (t: number) => ({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag });
      ctx.strokeStyle = "rgba(0,0,0,0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const p = at(i / 20);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      for (let i = 0; i < d.count; i++) {
        const a = at((i + 0.1) / d.count);
        const b = at((i + 0.9) / d.count);
        const m = at((i + 0.5) / d.count);
        ctx.fillStyle = d.colors[i % d.colors.length];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(m.x, m.y + d.size);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case "cloud": {
      const cx = d.x * W;
      const cy = d.y * H;
      const s = d.size;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(cx - s * 0.28, cy, s * 0.26, 0, Math.PI * 2);
      ctx.arc(cx, cy - s * 0.12, s * 0.34, 0, Math.PI * 2);
      ctx.arc(cx + s * 0.3, cy + s * 0.02, s * 0.24, 0, Math.PI * 2);
      ctx.fill();
      roundRectPath(ctx, cx - s * 0.54, cy, s * 1.08, s * 0.26, s * 0.13);
      ctx.fill();
      break;
    }
    case "rainbow": {
      const cx = d.x * W;
      const cy = d.y * H;
      ctx.lineWidth = d.width;
      d.colors.forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.beginPath();
        ctx.arc(cx, cy, d.size / 2 - i * d.width, Math.PI, 0);
        ctx.stroke();
      });
      break;
    }
    case "smiley": {
      const cx = d.x * W;
      const cy = d.y * H;
      const r = d.size / 2;
      withRotation(ctx, cx, cy, d.rotate, () => {
        ctx.fillStyle = d.color;
        ctx.strokeStyle = "#24232A";
        ctx.lineWidth = Math.max(2, r * 0.09);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#24232A";
        ctx.beginPath();
        ctx.ellipse(cx - r * 0.34, cy - r * 0.2, r * 0.1, r * 0.17, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + r * 0.34, cy - r * 0.2, r * 0.1, r * 0.17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx, cy + r * 0.05, r * 0.52, 0.18 * Math.PI, 0.82 * Math.PI);
        ctx.stroke();
      });
      break;
    }
    case "moon": {
      const cx = d.x * W;
      const cy = d.y * H;
      const r = d.size / 2;
      if (d.glow) {
        ctx.save();
        ctx.shadowColor = d.glow;
        ctx.shadowBlur = 40 * unit(ctx);
        ctx.fillStyle = d.glow;
        ctx.globalAlpha *= 0.25;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Crescent: the disc minus an offset disc (even-odd), clipped to the disc.
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.moveTo(cx + r * 0.42 + r * 0.86, cy - r * 0.22);
      ctx.arc(cx + r * 0.42, cy - r * 0.22, r * 0.86, 0, Math.PI * 2);
      ctx.fillStyle = d.color;
      ctx.fill("evenodd");
      break;
    }
    case "squiggle": {
      const x0 = d.x * W;
      const y0 = d.y * H;
      withRotation(ctx, x0 + d.w / 2, y0, d.rotate, () => {
        ctx.strokeStyle = d.color;
        ctx.lineWidth = d.width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const t = i / 60;
          const xx = x0 + t * d.w;
          const yy = y0 + Math.sin(t * Math.PI * 2 * d.waves) * d.amp;
          if (i === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      });
      break;
    }
    case "label": {
      const cx = d.x * W;
      const cy = d.y * H;
      withRotation(ctx, cx, cy, d.rotate, () => {
        ctx.font = fontString(d.font, d.size, d.weight);
        ctx.textAlign = d.align;
        ctx.textBaseline = "middle";
        setLetterSpacing(ctx, d.letterSpacing);
        const text = d.text
          .replace("{date}", formatStampDate(date))
          .replace("{stamp}", formatFilmStamp(date))
          .replace("{year}", String(date.getFullYear()));
        paintText(ctx, text, cx, cy, d.color === "auto" ? ink : d.color, d.effect);
      });
      break;
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Caption fitting
// ---------------------------------------------------------------------------

export type FittedText = { lines: string[]; fontSize: number; lineHeight: number };

/** Greedy word-wrap. Returns null when a word cannot fit on a line at this size. */
function wrapWords(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] | null {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (ctx.measureText(word).width > maxWidth) return null;
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Hard-breaks text by characters, adding an ellipsis when it still overflows. */
function breakByChars(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const lines: string[] = [];
  let current = "";
  for (const ch of text) {
    if (ctx.measureText(current + ch).width > maxWidth && current) {
      lines.push(current);
      current = ch.trimStart();
      if (lines.length === maxLines) break;
    } else {
      current += ch;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (lines.length === maxLines && lines.join("").length < text.replace(/\n/g, "").length) {
    let last = lines[maxLines - 1];
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.trimEnd()}…`;
  }
  return lines;
}

/**
 * Finds the largest font size (between the template's max and min) at which
 * the text fits inside the text area, wrapping up to `maxLines` lines.
 */
export function fitText(ctx: CanvasRenderingContext2D, template: PhotoTemplate, text: string, fontId: FontId): FittedText {
  const { area, fontSize, minFontSize, maxLines, effect } = template.text;
  // Leave room for outlines/shadows so they stay inside the design area too.
  const pad = (effect?.stroke?.width ?? 0) + Math.max(effect?.shadow?.x ?? 0, effect?.shadow?.y ?? 0);
  const maxWidth = area.width * template.width - pad * 2;
  const maxHeight = area.height * template.height - pad * 2;
  const lineHeightRatio = 1.12;

  for (let size = fontSize; size >= minFontSize; size -= 2) {
    ctx.font = fontString(fontId, size);
    const lines = wrapWords(ctx, text, maxWidth);
    if (!lines || lines.length > maxLines) continue;
    const lineHeight = size * lineHeightRatio;
    if (lines.length * lineHeight <= maxHeight + 0.5) return { lines, fontSize: size, lineHeight };
  }

  const size = minFontSize;
  ctx.font = fontString(fontId, size);
  const lineHeight = size * lineHeightRatio;
  const fitLines = Math.max(1, Math.min(maxLines, Math.floor(maxHeight / lineHeight)));
  return { lines: breakByChars(ctx, text, maxWidth, fitLines), fontSize: size, lineHeight };
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  template: PhotoTemplate,
  text: string,
  fontId: FontId,
  align: TextAlign,
  color: string,
) {
  const { area, effect } = template.text;
  const ax = area.x * template.width;
  const ay = area.y * template.height;
  const aw = area.width * template.width;
  const ah = area.height * template.height;
  const pad = (effect?.stroke?.width ?? 0) + Math.max(effect?.shadow?.x ?? 0, effect?.shadow?.y ?? 0);

  ctx.save();
  // Clip guarantees nothing escapes the design area, whatever the font metrics do.
  ctx.beginPath();
  ctx.rect(ax, ay, aw, ah);
  ctx.clip();

  setLetterSpacing(ctx, 0);
  const fitted = fitText(ctx, template, text, fontId);
  ctx.font = fontString(fontId, fitted.fontSize);
  ctx.textBaseline = "middle";
  ctx.textAlign = align;
  const x = align === "left" ? ax + pad : align === "right" ? ax + aw - pad : ax + aw / 2;
  const blockHeight = fitted.lines.length * fitted.lineHeight;
  const startY = ay + (ah - blockHeight) / 2 + fitted.lineHeight / 2;
  fitted.lines.forEach((line, i) => paintText(ctx, line, x, startY + i * fitted.lineHeight, color, effect));
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export type ExportResult = { blob: Blob; width: number; height: number; format: ExportFormat };

export async function exportComposition(input: RenderInput, format: ExportFormat): Promise<ExportResult> {
  await Promise.all([ensureFontsLoaded(input.template, input.settings), preloadStickers(input.settings.stickers ?? [])]);
  const sizes = input.photos.map((p) => (p ? sourceSize(p) : { width: 0, height: 0 }));
  const scale = computeExportScale(input.template, sizes);
  const canvas = document.createElement("canvas");
  renderComposition(canvas, input, { scale, opaque: format === "jpeg" });
  const blob = await canvasToBlob(canvas, format === "png" ? "image/png" : "image/jpeg", 0.92);
  const result = { blob, width: canvas.width, height: canvas.height, format };
  // Release the backing store promptly; large canvases are memory hungry.
  canvas.width = 0;
  canvas.height = 0;
  return result;
}
