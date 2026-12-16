/**
 * A tiny SVG element model for sticker artwork.
 *
 * Every sticker is rendered in three passes from the same element tree:
 *   1. "shadow": the silhouette, offset and translucent (soft drop shadow)
 *   2. "cut":    the silhouette with a thick white stroke (die-cut sticker border)
 *   3. "art":    the actual artwork
 * Elements marked `cut: false` (glows, translucent light) are skipped in passes 1–2.
 */

const GEOMETRY_SKIP = new Set(["fill", "stroke", "stroke-width", "opacity", "fill-opacity", "stroke-opacity", "filter", "clip-path", "cut", "paint-order", "stroke-dasharray", "stroke-linejoin", "stroke-linecap"]);

export function el(tag, attrs = {}, children = []) {
  return { tag, attrs, children: [].concat(children).flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false) };
}

/** Group helper. */
export const g = (attrs, ...children) => el("g", attrs, children);

const fmt = (v) => (typeof v === "number" ? +v.toFixed(2) : v);

function attrString(attrs, skip) {
  return Object.entries(attrs)
    .filter(([k, v]) => v !== undefined && v !== null && v !== false && !(skip && skip.has(k)) && k !== "cut")
    .map(([k, v]) => `${k}="${fmt(v)}"`)
    .join(" ");
}

function escapeText(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function render(node, mode = "art", cut = 0, color = "#fff") {
  if (Array.isArray(node)) return node.map((n) => render(n, mode, cut, color)).join("");
  if (node === null || node === undefined || node === false) return "";
  if (typeof node === "string" || typeof node === "number") return escapeText(node);
  const { tag, attrs, children } = node;
  if (mode !== "art" && attrs.cut === false) return "";

  if (mode === "art") {
    const a = attrString(attrs);
    const inner = render(children, mode, cut, color);
    return inner ? `<${tag} ${a}>${inner}</${tag}>` : `<${tag} ${a}/>`;
  }

  // Silhouette passes: keep geometry and transforms, paint everything in one colour,
  // and widen every outline so the white border hugs the whole character.
  if (tag === "g") {
    const keep = attrs.transform ? ` transform="${attrs.transform}"` : "";
    return `<g${keep}>${render(children, mode, cut, color)}</g>`;
  }
  const stroked = attrs.stroke && attrs.stroke !== "none";
  const own = stroked ? Number(attrs["stroke-width"] ?? 1) : 0;
  const filled = attrs.fill !== "none";
  const a = attrString(attrs, GEOMETRY_SKIP);
  const paint = `fill="${filled ? color : "none"}" stroke="${color}" stroke-width="${fmt(own + cut * 2)}" stroke-linejoin="round" stroke-linecap="round"`;
  const inner = render(children, mode, cut, color);
  return inner ? `<${tag} ${a} ${paint}>${inner}</${tag}>` : `<${tag} ${a} ${paint}/>`;
}

/** Collects gradients/clip paths for one sticker and hands out unique ids. */
export function createDefs(prefix = "d") {
  let n = 0;
  const items = [];
  const id = () => `${prefix}${++n}`;
  const stopsXml = (stops) => stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op !== undefined ? ` stop-opacity="${op}"` : ""}/>`).join("");
  return {
    linear(stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1, units } = {}) {
      const i = id();
      const u = units ? ` gradientUnits="${units}"` : "";
      items.push(`<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${u}>${stopsXml(stops)}</linearGradient>`);
      return `url(#${i})`;
    },
    radial(stops, { cx = 0.5, cy = 0.5, r = 0.5, fx, fy, units } = {}) {
      const i = id();
      const f = fx !== undefined ? ` fx="${fx}" fy="${fy}"` : "";
      const u = units ? ` gradientUnits="${units}"` : "";
      items.push(`<radialGradient id="${i}" cx="${cx}" cy="${cy}" r="${r}"${f}${u}>${stopsXml(stops)}</radialGradient>`);
      return `url(#${i})`;
    },
    clip(d) {
      const i = id();
      items.push(`<clipPath id="${i}"><path d="${d}"/></clipPath>`);
      return `url(#${i})`;
    },
    pattern(w, h, inner) {
      const i = id();
      items.push(`<pattern id="${i}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${inner}</pattern>`);
      return `url(#${i})`;
    },
    xml: () => items.join(""),
  };
}

/**
 * Wraps artwork into a complete die-cut sticker SVG. The viewBox is generous;
 * the build step trims it to the visible pixels.
 */
export function stickerSvg({ art, defs, cut = 13, shadow = true, viewBox = [-120, -120, 880, 1000], style = "" }) {
  const shadowPass = shadow ? `<g transform="translate(0 10)" opacity="0.22">${render(art, "cut", cut, "#1B1530")}</g>` : "";
  const cutPass = `<g>${render(art, "cut", cut, "#FFFFFF")}</g>`;
  const artPass = render(art, "art");
  const [x, y, w, h] = viewBox;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">` +
    (style ? `<style>${style}</style>` : "") +
    `<defs>${defs ? defs.xml() : ""}</defs>${shadowPass}${cutPass}${artPass}</svg>`
  );
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

export const P = (x, y) => [x, y];
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const polar = (c, r, a) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
export const pt = (p) => `${fmt(p[0])},${fmt(p[1])}`;

/** Point on a quadratic Bézier. */
export function quadAt(p0, p1, p2, t) {
  return lerp(lerp(p0, p1, t), lerp(p1, p2, t), t);
}

/** Star / burst polygon points. */
export function starPoints(cx, cy, outer, inner, n, rot = -Math.PI / 2, jitter = 0, seed = 1) {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280 - 0.5) * 2;
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = (i % 2 ? inner : outer) * (1 + (jitter ? rnd() * jitter : 0));
    pts.push(polar([cx, cy], r, rot + (i * Math.PI) / n));
  }
  return pts.map(pt).join(" ");
}

/** Smooth closed blob through points (Catmull-Rom → cubic Bézier). */
export function blobPath(points, tension = 1) {
  const n = points.length;
  let d = `M${pt(points[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1 = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2 = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += ` C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return d + "Z";
}

/** Mirror an element tree horizontally around x = cx. */
export const mirror = (cx, ...children) => g({ transform: `matrix(-1 0 0 1 ${cx * 2} 0)` }, ...children);
