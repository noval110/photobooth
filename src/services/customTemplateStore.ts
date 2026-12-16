import type { NormalizedRect } from "../types";
import { formatBytes } from "../utils/imageUtils";

/**
 * Uploaded template designs, kept in memory only. Nothing is uploaded, and
 * nothing is written to localStorage/sessionStorage: a reload clears them.
 *
 * Each design is decoded once (EXIF orientation applied) into a drawable
 * bitmap for the synchronous Canvas renderer, plus a smaller preview copy and
 * a low-resolution alpha mask used for hole detection and slot checks.
 */

export type DesignFormat = "PNG" | "JPG" | "WebP";

export const DESIGN_TYPES: Record<string, DesignFormat> = {
  "image/png": "PNG",
  "image/jpeg": "JPG",
  "image/webp": "WebP",
};
export const DESIGN_ACCEPT = "image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp";
export const MAX_DESIGN_BYTES = 10 * 1024 * 1024;
/** Smallest accepted short side. */
export const MIN_DESIGN_EDGE = 300;
/** Below this short side the export may look soft. */
export const LOW_RES_EDGE = 800;
/** Larger designs are scaled down to this long side (also the export cap). */
export const MAX_DESIGN_EDGE = 4800;
const PREVIEW_EDGE = 1600;
const ANALYSIS_EDGE = 320;

type Drawable = ImageBitmap | HTMLCanvasElement;

export type DesignImage = {
  id: string;
  /** Full-resolution design, orientation applied. */
  source: Drawable;
  /** Smaller copy for on-screen previews (null when the design is already small). */
  preview: Drawable | null;
  /** Object URL of the original file, for <img> previews. Revoked on release. */
  url: string;
  width: number;
  height: number;
  /** Size of the file before any downscaling. */
  originalWidth: number;
  originalHeight: number;
  fileName: string;
  fileSize: number;
  format: DesignFormat;
  /** Share of pixels that are (partly) transparent, 0–1. */
  transparentRatio: number;
  transparent: boolean;
  /** Average colour of the visible pixels. */
  tone: string;
  /** Transparent regions that look like photo holes, in reading order (max 4). */
  holes: NormalizedRect[];
  /** How many hole-like regions were found in total (may exceed 4). */
  holeCount: number;
  /** Low-res mask, 1 = see-through. */
  mask: { width: number; height: number; data: Uint8Array };
};

export class DesignError extends Error {}

const images = new Map<string, DesignImage>();

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const TYPE_NAMES: Record<string, string> = {
  "image/gif": "a GIF",
  "image/svg+xml": "an SVG",
  "image/heic": "a HEIC photo",
  "image/heif": "a HEIF photo",
  "image/avif": "an AVIF",
  "image/bmp": "a BMP",
  "image/tiff": "a TIFF",
  "application/pdf": "a PDF",
};

const EXT_TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

/** Reads the file signature, so a renamed file can't pass as a PNG/JPG/WebP. */
async function sniffType(file: File): Promise<string | null> {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(0, 3) === "GIF") return "image/gif";
  return null;
}

/** Throws a DesignError with a friendly message when the file isn't a usable design. */
export async function validateDesignFile(file: File): Promise<DesignFormat> {
  const name = file.name || "That file";
  const ext = /\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase() ?? "";
  const declared = file.type || EXT_TYPES[ext] || "";
  if (!DESIGN_TYPES[declared]) {
    const kind = TYPE_NAMES[declared] ?? (ext ? `a .${ext} file` : "not an image");
    throw new DesignError(`“${name}” is ${kind}. Upload your design as a PNG, JPG or WebP.`);
  }
  if (file.size === 0) throw new DesignError(`“${name}” is empty. Try exporting your design again.`);
  if (file.size > MAX_DESIGN_BYTES) {
    throw new DesignError(`“${name}” is ${formatBytes(file.size)}. The limit is 10 MB, so export a smaller size or compress it.`);
  }
  const actual = await sniffType(file);
  if (!actual || !DESIGN_TYPES[actual]) {
    throw new DesignError(`“${name}” isn't a valid PNG, JPG or WebP image, even though its name says it is.`);
  }
  return DESIGN_TYPES[actual];
}

// ---------------------------------------------------------------------------
// Decoding
// ---------------------------------------------------------------------------

async function decode(file: File): Promise<Drawable | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      // Apply EXIF orientation so phone photos/exports aren't sideways.
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      /* older engines reject the options bag: fall back to <img>, which also honours EXIF */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const sizeOf = (src: Drawable | HTMLImageElement) =>
  src instanceof HTMLImageElement ? { width: src.naturalWidth, height: src.naturalHeight } : { width: src.width, height: src.height };

function drawScaled(src: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new DesignError("Canvas isn't available in this browser.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, width, height);
  return canvas;
}

const fit = (w: number, h: number, edge: number) => {
  const k = Math.min(1, edge / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
};

// ---------------------------------------------------------------------------
// Analysis
// ---------------------------------------------------------------------------

const toHex = (n: number) => Math.round(n).toString(16).padStart(2, "0");

/** Connected see-through regions that look like photo holes (solid, not tiny, not a hairline border). */
function findHoles(mask: Uint8Array, w: number, h: number) {
  const labels = new Int32Array(w * h);
  const stack = new Int32Array(w * h);
  const found: { minX: number; minY: number; maxX: number; maxY: number; count: number }[] = [];
  let label = 0;
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || labels[start]) continue;
    label++;
    let top = 0;
    stack[top++] = start;
    labels[start] = label;
    let minX = w, minY = h, maxX = 0, maxY = 0, count = 0;
    while (top) {
      const i = stack[--top];
      const x = i % w;
      const y = (i - x) / w;
      count++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      const push = (j: number) => {
        if (mask[j] && !labels[j]) {
          labels[j] = label;
          stack[top++] = j;
        }
      };
      if (x > 0) push(i - 1);
      if (x < w - 1) push(i + 1);
      if (y > 0) push(i - w);
      if (y < h - 1) push(i + w);
    }
    found.push({ minX, minY, maxX, maxY, count });
  }

  const total = w * h;
  const holes = found.filter((c) => {
    const bw = c.maxX - c.minX + 1;
    const bh = c.maxY - c.minY + 1;
    return c.count >= total * 0.01 && c.count <= total * 0.92 && bw >= w * 0.05 && bh >= h * 0.05 && c.count / (bw * bh) >= 0.45;
  });

  const rects = holes
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((c) => {
      // Grow by one mask cell so the photo reaches under the design's anti-aliased edge.
      const x0 = Math.max(0, c.minX - 1);
      const y0 = Math.max(0, c.minY - 1);
      const x1 = Math.min(w, c.maxX + 2);
      const y1 = Math.min(h, c.maxY + 2);
      return { x: x0 / w, y: y0 / h, width: (x1 - x0) / w, height: (y1 - y0) / h };
    });

  // Reading order: rows top → bottom (rects whose centres are close count as one row), then left → right.
  rects.sort((a, b) => {
    const ay = a.y + a.height / 2;
    const by = b.y + b.height / 2;
    if (Math.abs(ay - by) > Math.min(a.height, b.height) / 2) return ay - by;
    return a.x - b.x;
  });
  return { holes: rects, holeCount: holes.length };
}

function analyse(src: CanvasImageSource, width: number, height: number) {
  const size = fit(width, height, ANALYSIS_EDGE);
  const canvas = drawScaled(src, size.width, size.height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new DesignError("Canvas isn't available in this browser.");
  const { data } = ctx.getImageData(0, 0, size.width, size.height);
  canvas.width = 0;
  canvas.height = 0;

  const mask = new Uint8Array(size.width * size.height);
  let partly = 0;
  let r = 0, g = 0, b = 0, weight = 0;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const a = data[i + 3];
    if (a < 250) partly++;
    if (a < 128) mask[p] = 1;
    if (a > 0) {
      const k = a / 255;
      r += data[i] * k;
      g += data[i + 1] * k;
      b += data[i + 2] * k;
      weight += k;
    }
  }
  const total = size.width * size.height;
  const transparentRatio = partly / total;
  const tone = weight ? `#${toHex(r / weight)}${toHex(g / weight)}${toHex(b / weight)}`.toUpperCase() : "#FFFFFF";
  return { transparentRatio, tone, mask: { width: size.width, height: size.height, data: mask }, ...findHoles(mask, size.width, size.height) };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Validates, decodes and analyses a design file, then keeps it in memory. */
export async function importDesign(file: File): Promise<DesignImage> {
  const format = await validateDesignFile(file);
  let decoded: Drawable | HTMLImageElement;
  try {
    decoded = await decode(file);
  } catch {
    throw new DesignError(`We couldn't open “${file.name}”. The file may be damaged, so try exporting it again.`);
  }
  const original = sizeOf(decoded);
  if (Math.min(original.width, original.height) < MIN_DESIGN_EDGE) {
    if (decoded instanceof ImageBitmap) decoded.close();
    throw new DesignError(
      `Your design is ${original.width} × ${original.height} px. Use at least ${MIN_DESIGN_EDGE} px on the shorter side.`,
    );
  }

  // Normalise to a drawable at (at most) the export cap.
  const target = fit(original.width, original.height, MAX_DESIGN_EDGE);
  let source: Drawable;
  if (target.width !== original.width || decoded instanceof HTMLImageElement) {
    source = drawScaled(decoded, target.width, target.height);
    if (decoded instanceof ImageBitmap) decoded.close();
  } else {
    source = decoded;
  }
  const previewSize = fit(target.width, target.height, PREVIEW_EDGE);
  const preview = previewSize.width < target.width ? drawScaled(source, previewSize.width, previewSize.height) : null;
  const analysis = analyse(source, target.width, target.height);

  const image: DesignImage = {
    id: `design-${newId()}`,
    source,
    preview,
    url: URL.createObjectURL(file),
    width: target.width,
    height: target.height,
    originalWidth: original.width,
    originalHeight: original.height,
    fileName: file.name,
    fileSize: file.size,
    format,
    transparentRatio: analysis.transparentRatio,
    transparent: format !== "JPG" && analysis.transparentRatio > 0.002,
    tone: analysis.tone,
    holes: format !== "JPG" ? analysis.holes : [],
    holeCount: format !== "JPG" ? analysis.holeCount : 0,
    mask: analysis.mask,
  };
  images.set(image.id, image);
  return image;
}

export function getDesignImage(id: string | null | undefined): DesignImage | undefined {
  return id ? images.get(id) : undefined;
}

/**
 * The drawable for a render `outWidth` px wide: the preview copy when it's
 * sharp enough (fast live previews), the full image otherwise (exports).
 */
export function getDesignSource(id: string, outWidth: number): CanvasImageSource | null {
  const image = images.get(id);
  if (!image) return null;
  if (image.preview && image.preview.width >= outWidth) return image.preview;
  return image.source;
}

/** Share of `rect` (normalized) where the design is see-through, 0–1. */
export function designVisibility(id: string, rect: NormalizedRect): number {
  const image = images.get(id);
  if (!image) return 1;
  const { width: w, height: h, data } = image.mask;
  const x0 = Math.max(0, Math.floor(rect.x * w));
  const y0 = Math.max(0, Math.floor(rect.y * h));
  const x1 = Math.min(w, Math.ceil((rect.x + rect.width) * w));
  const y1 = Math.min(h, Math.ceil((rect.y + rect.height) * h));
  let open = 0;
  let total = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      open += data[y * w + x];
      total++;
    }
  }
  return total ? open / total : 0;
}

const freeDrawable = (d: Drawable | null) => {
  if (!d) return;
  if (d instanceof HTMLCanvasElement) {
    d.width = 0;
    d.height = 0;
  } else {
    d.close();
  }
};

export function releaseDesign(id: string) {
  const image = images.get(id);
  if (!image) return;
  images.delete(id);
  URL.revokeObjectURL(image.url);
  freeDrawable(image.source);
  freeDrawable(image.preview);
}

/** Frees every design except the ones still referenced. */
export function retainDesigns(keep: (string | null | undefined)[]) {
  const ids = new Set(keep.filter(Boolean));
  for (const id of [...images.keys()]) if (!ids.has(id)) releaseDesign(id);
}
