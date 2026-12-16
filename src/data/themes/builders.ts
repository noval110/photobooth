import type { Decoration, NormalizedRect, PhotoSlot, PhotoTemplate } from "../../types";

/**
 * Template geometry is authored in "base px" and stored normalized (0–1), so one
 * definition renders identically as a tiny gallery preview or a 4K export.
 */
export const px = (value: number, total: number) => Number((value / total).toFixed(6));

export const area = (x: number, y: number, w: number, h: number, W: number, H: number): NormalizedRect => ({
  x: px(x, W),
  y: px(y, H),
  width: px(w, W),
  height: px(h, H),
});

export const slot = (x: number, y: number, w: number, h: number, W: number, H: number, extra: Partial<PhotoSlot> = {}): PhotoSlot => ({
  ...area(x, y, w, h, W, H),
  ...extra,
});

/** Four slots stacked vertically (photo strip). */
export function stacked(o: { W: number; H: number; left: number; top: number; w: number; h: number; gap: number }): PhotoSlot[] {
  return Array.from({ length: 4 }, (_, i) => slot(o.left, o.top + i * (o.h + o.gap), o.w, o.h, o.W, o.H));
}

/** Four slots in a 2×2 grid. */
export function grid(o: { W: number; H: number; left: number; top: number; w: number; h: number; gapX: number; gapY: number }): PhotoSlot[] {
  return [0, 1, 2, 3].map((i) =>
    slot(o.left + (i % 2) * (o.w + o.gapX), o.top + Math.floor(i / 2) * (o.h + o.gapY), o.w, o.h, o.W, o.H),
  );
}

/** Four slots side by side. */
export function row(o: { W: number; H: number; left: number; top: number; w: number; h: number; gap: number }): PhotoSlot[] {
  return [0, 1, 2, 3].map((i) => slot(o.left + i * (o.w + o.gap), o.top, o.w, o.h, o.W, o.H));
}

/** An arbitrary quadrilateral panel (base px) → bounding-box slot + clip polygon. */
export function panel(points: [number, number][], W: number, H: number): PhotoSlot {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const w = Math.max(...xs) - minX;
  const h = Math.max(...ys) - minY;
  return {
    x: px(minX, W),
    y: px(minY, H),
    width: px(w, W),
    height: px(h, H),
    clip: points.map(([x, y]) => [px(x - minX, w), px(y - minY, h)]),
  };
}

/** Normalizes a polygon authored in base px. */
export const poly = (points: [number, number][], W: number, H: number): [number, number][] =>
  points.map(([x, y]) => [px(x, W), px(y, H)]);

/** Clip polygon for an arched window (rounded or gothic-pointed top), in slot-relative coords. */
export function archClip(w: number, h: number, pointed = false, steps = 18): [number, number][] {
  const pts: [number, number][] = [];
  if (pointed) {
    // Two arcs of radius w, centred on the opposite edges, meeting at the apex.
    const rise = w * Math.sin(Math.PI / 3);
    for (let i = 0; i <= steps; i++) {
      const a = Math.PI - (i / steps) * (Math.PI / 3);
      pts.push([(w + Math.cos(a) * w) / w, (rise - Math.sin(a) * w) / h]);
    }
    for (let i = 1; i <= steps; i++) {
      const a = Math.PI / 3 - (i / steps) * (Math.PI / 3);
      pts.push([(Math.cos(a) * w) / w, (rise - Math.sin(a) * w) / h]);
    }
  } else {
    const r = w / 2;
    for (let i = 0; i <= steps; i++) {
      const a = Math.PI - (i / steps) * Math.PI;
      pts.push([(r + Math.cos(a) * r) / w, (r - Math.sin(a) * r) / h]);
    }
  }
  pts.push([1, 1], [0, 1]);
  return pts.map(([x, y]) => [Number(x.toFixed(5)), Number(Math.max(0, y).toFixed(5))]);
}

/** Clip polygon with cut corners (sci-fi / cyber frames). `c` is the cut as a fraction of width. */
export function chamferClip(w: number, h: number, c: number): [number, number][] {
  const cx = c;
  const cy = (c * w) / h;
  return [
    [cx, 0],
    [1, 0],
    [1, 1 - cy],
    [1 - cx, 1],
    [0, 1],
    [0, cy],
  ];
}

/** Parallelogram clip leaning right by `k` (fraction of width). */
export const skewClip = (k: number): [number, number][] => [
  [k, 0],
  [1, 0],
  [1 - k, 1],
  [0, 1],
];

type ThemeDef = Omit<PhotoTemplate, "photoCount" | "decorations" | "photo"> &
  Partial<Pick<PhotoTemplate, "decorations" | "photo">>;

/** Fills shared defaults so every theme keeps the renderer's data contract. */
export function theme(def: ThemeDef): PhotoTemplate {
  return {
    photoCount: 4,
    decorations: [] as Decoration[],
    photo: { radius: 0 },
    ...def,
  };
}

/** A centred text label decoration (common enough to deserve a helper). */
export function label(
  text: string,
  x: number,
  y: number,
  size: number,
  font: Extract<Decoration, { kind: "label" }>["font"],
  color: string,
  extra: Partial<Extract<Decoration, { kind: "label" }>> = {},
): Decoration {
  return { kind: "label", text, x, y, size, font, align: "center", letterSpacing: 0, color, ...extra };
}
