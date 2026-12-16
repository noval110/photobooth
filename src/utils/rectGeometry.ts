import type { NormalizedRect } from "../types";

/** Resize handles: edges and corners. */
export type Handle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export const HANDLES: Handle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

export type SnapTargets = { x: number[]; y: number[] };
export type Guides = { x: number[]; y: number[] };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Moves a rect by (dx, dy), keeping it inside 0–1. */
export function moveRect(r: NormalizedRect, dx: number, dy: number): NormalizedRect {
  return { ...r, x: clamp(r.x + dx, 0, 1 - r.width), y: clamp(r.y + dy, 0, 1 - r.height) };
}

/**
 * Drags one edge/corner of `start` by (dx, dy). The opposite edge stays put.
 * `ratio` (normalized width / height) keeps the shape for corner handles.
 */
export function resizeRect(
  start: NormalizedRect,
  handle: Handle,
  dx: number,
  dy: number,
  min: { width: number; height: number },
  ratio: number | null = null,
): NormalizedRect {
  let x0 = start.x;
  let y0 = start.y;
  let x1 = start.x + start.width;
  let y1 = start.y + start.height;
  if (handle.includes("w")) x0 = clamp(x0 + dx, 0, x1 - min.width);
  if (handle.includes("e")) x1 = clamp(x1 + dx, x0 + min.width, 1);
  if (handle.includes("n")) y0 = clamp(y0 + dy, 0, y1 - min.height);
  if (handle.includes("s")) y1 = clamp(y1 + dy, y0 + min.height, 1);

  if (ratio && handle.length === 2) {
    let w = x1 - x0;
    let h = y1 - y0;
    if (w / h > ratio) w = h * ratio;
    else h = w / ratio;
    // Shrink further if keeping the ratio would leave the canvas.
    const maxW = handle.includes("w") ? x1 : 1 - x0;
    const maxH = handle.includes("n") ? y1 : 1 - y0;
    const k = Math.min(1, maxW / w, maxH / h);
    w *= k;
    h *= k;
    if (handle.includes("w")) x0 = x1 - w;
    else x1 = x0 + w;
    if (handle.includes("n")) y0 = y1 - h;
    else y1 = y0 + h;
  }
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/** Snap lines: canvas edges and centre plus the edges/centres of `others`. */
export function snapTargets(others: NormalizedRect[]): SnapTargets {
  return {
    x: [0, 0.5, 1, ...others.flatMap((o) => [o.x, o.x + o.width / 2, o.x + o.width])],
    y: [0, 0.5, 1, ...others.flatMap((o) => [o.y, o.y + o.height / 2, o.y + o.height])],
  };
}

/** The closest target to any of `edges` within `tolerance`: returns the shift to apply. */
function nearest(edges: number[], targets: number[], tolerance: number) {
  let best: { shift: number; line: number } | null = null;
  for (const e of edges) {
    for (const t of targets) {
      const d = t - e;
      if (Math.abs(d) <= tolerance && (!best || Math.abs(d) < Math.abs(best.shift))) best = { shift: d, line: t };
    }
  }
  return best;
}

/** Snaps a moved rect so one of its edges or its centre lines up with a target. */
export function snapMove(r: NormalizedRect, targets: SnapTargets, tol: { x: number; y: number }) {
  const guides: Guides = { x: [], y: [] };
  let { x, y } = r;
  const sx = nearest([r.x, r.x + r.width / 2, r.x + r.width], targets.x, tol.x);
  if (sx) {
    x = clamp(x + sx.shift, 0, 1 - r.width);
    guides.x.push(sx.line);
  }
  const sy = nearest([r.y, r.y + r.height / 2, r.y + r.height], targets.y, tol.y);
  if (sy) {
    y = clamp(y + sy.shift, 0, 1 - r.height);
    guides.y.push(sy.line);
  }
  return { rect: { ...r, x, y }, guides };
}

/** Snaps only the edges a resize handle is dragging. */
export function snapResize(
  r: NormalizedRect,
  handle: Handle,
  targets: SnapTargets,
  tol: { x: number; y: number },
  min: { width: number; height: number },
) {
  const guides: Guides = { x: [], y: [] };
  let x0 = r.x;
  let y0 = r.y;
  let x1 = r.x + r.width;
  let y1 = r.y + r.height;
  if (handle.includes("w")) {
    const s = nearest([x0], targets.x, tol.x);
    if (s && x1 - (x0 + s.shift) >= min.width) {
      x0 += s.shift;
      guides.x.push(s.line);
    }
  }
  if (handle.includes("e")) {
    const s = nearest([x1], targets.x, tol.x);
    if (s && x1 + s.shift - x0 >= min.width) {
      x1 += s.shift;
      guides.x.push(s.line);
    }
  }
  if (handle.includes("n")) {
    const s = nearest([y0], targets.y, tol.y);
    if (s && y1 - (y0 + s.shift) >= min.height) {
      y0 += s.shift;
      guides.y.push(s.line);
    }
  }
  if (handle.includes("s")) {
    const s = nearest([y1], targets.y, tol.y);
    if (s && y1 + s.shift - y0 >= min.height) {
      y1 += s.shift;
      guides.y.push(s.line);
    }
  }
  return { rect: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }, guides };
}

/** True when two rect lists are the same within a small tolerance. */
export function sameRects(a: NormalizedRect[], b: NormalizedRect[], eps = 0.002) {
  return (
    a.length === b.length &&
    a.every((r, i) => Math.abs(r.x - b[i].x) < eps && Math.abs(r.y - b[i].y) < eps && Math.abs(r.width - b[i].width) < eps && Math.abs(r.height - b[i].height) < eps)
  );
}
