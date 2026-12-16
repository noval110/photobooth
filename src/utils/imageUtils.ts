/** Source rectangle that crops `src` to fill `dest` without distortion (CSS object-fit: cover). */
export function coverCrop(srcW: number, srcH: number, destW: number, destH: number) {
  const srcRatio = srcW / srcH;
  const destRatio = destW / destH;
  let sw = srcW;
  let sh = srcH;
  if (srcRatio > destRatio) {
    sw = srcH * destRatio;
  } else {
    sh = srcW / destRatio;
  }
  return { sx: (srcW - sw) / 2, sy: (srcH - sh) / 2, sw, sh };
}

export function parseHex(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** WCAG relative luminance (0 = black, 1 = white). */
export function luminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 1;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** A readable ink colour for text drawn on `background`. */
export function inkFor(background: string): string {
  return luminance(background) > 0.36 ? "#24232A" : "#FFFFFF";
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  if (radius === 0) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The browser could not encode the image."))),
      type,
      quality,
    );
  });
}

/** AngelicaStudio-YYYYMMDD-HHMMSS */
export function timestampedFilename(ext: string, date = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  const stamp = `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(
    date.getMinutes(),
  )}${p(date.getSeconds())}`;
  return `AngelicaStudio-${stamp}.${ext}`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a moment to start the download before releasing the URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function formatStampDate(date = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(date.getDate())}.${p(date.getMonth() + 1)}.${date.getFullYear()}`;
}

/** Film-camera style date stamp, e.g. '26 11 23 */
export function formatFilmStamp(date = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `'${String(date.getFullYear()).slice(2)} ${p(date.getMonth() + 1)} ${p(date.getDate())}`;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const bitmapCache = new WeakMap<Blob, Promise<ImageBitmap | HTMLImageElement>>();

/** Decodes a captured photo once and caches the decoded image per Blob. */
export function decodePhoto(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  let pending = bitmapCache.get(blob);
  if (!pending) {
    pending =
      typeof createImageBitmap === "function"
        ? createImageBitmap(blob)
        : new Promise((resolve, reject) => {
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error("Could not decode photo."));
            img.src = url;
          });
    pending.catch(() => bitmapCache.delete(blob));
    bitmapCache.set(blob, pending);
  }
  return pending;
}

export function sourceSize(src: CanvasImageSource): { width: number; height: number } {
  if (src instanceof HTMLVideoElement) return { width: src.videoWidth, height: src.videoHeight };
  if (src instanceof HTMLImageElement) return { width: src.naturalWidth, height: src.naturalHeight };
  const s = src as { width: number; height: number };
  return { width: Number(s.width), height: Number(s.height) };
}
