/**
 * Chibi character rig: big head, small body, stroke-based limbs with merged
 * outlines, poseable arms/legs, hands with finger shapes, anime eyes and mouths.
 * Characters (costume, hair, headwear) and poses are pure data + small draw
 * functions on top of this.
 */
import { ang, el, g, lerp, polar, pt, quadAt } from "./svg.mjs";

export const X = 320;
export const HEAD = { cx: 320, cy: 250, rx: 132, ry: 120 };
export const EYE_Y = 266;
export const EYE_DX = 54;
export const MOUTH_Y = 324;
export const SHOULDER = { L: [266, 386], R: [374, 386] };
export const HIP = { L: [294, 468], R: [346, 468] };
export const TORSO_D = "M284,356 L356,356 Q378,356 380,378 L386,452 Q388,478 362,478 L278,478 Q252,478 254,452 L260,378 Q262,356 284,356Z";

export const DEFAULT_ARMS = {
  L: { elbow: [244, 426], hand: [238, 468], kind: "mitt" },
  R: { elbow: [396, 426], hand: [402, 468], kind: "mitt" },
};
export const DEFAULT_LEGS = {
  L: { knee: [292, 518], foot: [288, 562] },
  R: { knee: [348, 518], foot: [352, 562] },
};

const quad = (pts) => (pts.length === 3 ? `M${pt(pts[0])} Q${pt(pts[1])} ${pt(pts[2])}` : `M${pt(pts[0])} L${pt(pts[1])}`);
const stroke = (d, color, w, extra = {}) => el("path", { d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra });

/** Sub-curve of a quadratic from t0 to 1 (de Casteljau). */
function tail(p0, p1, p2, t0) {
  return [quadAt(p0, p1, p2, t0), lerp(p1, p2, t0), p2];
}

function fingerSegs(hand, dir, kind, side) {
  const r = 18;
  const s = side === "L" ? -1 : 1;
  const f = (a, len, w = 12) => [polar(hand, r - 7, a), polar(hand, r + len - 7, a), w];
  switch (kind) {
    case "open":
      return [f(dir - 0.95, 14), f(dir - 0.32, 17), f(dir + 0.3, 17), f(dir + 0.92, 14), f(dir - s * 1.75, 11, 13)];
    case "point":
      return [f(dir, 22)];
    case "peace":
      return [f(dir - 0.3, 22), f(dir + 0.3, 22)];
    case "thumb":
      return [f(-Math.PI / 2, 19, 13)];
    default:
      return [];
  }
}

/** An arm from the shoulder through the elbow (as curve control) to the hand. */
export function arm(side, spec, ch) {
  const s = SHOULDER[side];
  const pts = [s, spec.elbow, spec.hand];
  const w = ch.armW ?? 30;
  const ol = ch.ol;
  const O = ch.outline;
  const h = spec.hand;
  const dir = ang(spec.elbow, h);
  const fingers = fingerSegs(h, dir, spec.kind, side);
  const handColor = ch.glove ? ch.glove.color : ch.skin;
  const hr = spec.kind === "fist" || spec.kind === "thumb" ? 20 : 18;

  const outline = [
    stroke(quad(pts), O, w + ol * 2),
    el("circle", { cx: h[0], cy: h[1], r: hr + ol, fill: O }),
    ...fingers.map(([a, b, fw]) => stroke(quad([a, b]), O, fw + ol * 2)),
  ];
  const fills = [stroke(quad(pts), ch.sleeve ?? ch.suit, w)];
  if (ch.forearm) fills.push(stroke(quad(tail(...pts, ch.forearm)), ch.skin, w));
  if (ch.glove) fills.push(stroke(quad(tail(...pts, ch.glove.from ?? 0.62)), ch.glove.color, w));
  if (ch.cuff) fills.push(stroke(quad(tail(...pts, ch.cuff.from)), ch.cuff.color, w + 6), stroke(quad(tail(...pts, ch.cuff.from + 0.12)), handColor, w));
  fills.push(...fingers.map(([a, b, fw]) => stroke(quad([a, b]), handColor, fw)));
  fills.push(el("circle", { cx: h[0], cy: h[1], r: hr, fill: handColor }));
  if (spec.kind === "fist" || spec.kind === "thumb") {
    const a = polar(h, 9, dir - 1.2);
    const b = polar(h, 9, dir + 1.2);
    fills.push(stroke(`M${pt(a)} Q${pt(polar(h, 15, dir))} ${pt(b)}`, O, 3, { cut: false, opacity: 0.55 }));
  }
  return g({}, outline, fills);
}

/** A leg from the hip through the knee to the foot, with a shoe. */
export function leg(side, spec, ch) {
  const pts = [HIP[side], spec.knee, spec.foot];
  const w = ch.legW ?? 36;
  const ol = ch.ol;
  const O = ch.outline;
  const f = spec.foot;
  const sx = side === "L" ? -5 : 5;
  const rot = spec.shoeRot ?? 0;
  const shoe = { cx: f[0] + sx, cy: f[1] + 6, rx: 26, ry: 17, transform: `rotate(${rot} ${f[0]} ${f[1]})` };
  return g(
    {},
    stroke(quad(pts), O, w + ol * 2),
    el("ellipse", { ...shoe, fill: O, rx: shoe.rx + ol, ry: shoe.ry + ol }),
    stroke(quad(pts), ch.legColor ?? ch.suit, w),
    ch.boot ? stroke(quad(tail(...pts, ch.boot.from ?? 0.55)), ch.boot.color, w) : null,
    ch.sock ? stroke(quad(tail(...pts, ch.sock.from ?? 0.5)), ch.sock.color, w - 2) : null,
    el("ellipse", { ...shoe, fill: ch.shoe ?? O }),
    el("ellipse", { cx: f[0] + sx - 6, cy: f[1] + 1, rx: 9, ry: 4.5, fill: "#FFFFFF", opacity: 0.45, transform: shoe.transform, cut: false }),
  );
}

export function torso(ch, D) {
  const clip = D.clip(TORSO_D);
  return g(
    {},
    el("path", { d: TORSO_D, fill: ch.suit, stroke: ch.outline, "stroke-width": ch.ol, "stroke-linejoin": "round" }),
    g(
      { "clip-path": clip, cut: false },
      ch.torsoDetail ? ch.torsoDetail(D) : null,
      // Cel shadow on the right side and under the head.
      el("path", { d: "M356,356 Q372,420 358,478 L400,478 L400,356Z", fill: ch.suitShade ?? "#000", opacity: ch.suitShade ? 1 : 0.12 }),
      el("ellipse", { cx: 320, cy: 356, rx: 70, ry: 18, fill: ch.suitShade ?? "#000", opacity: ch.suitShade ? 0.9 : 0.12 }),
    ),
    el("path", { d: TORSO_D, fill: "none", stroke: ch.outline, "stroke-width": ch.ol, "stroke-linejoin": "round", cut: false }),
    ch.torsoFront ? ch.torsoFront(D) : null,
  );
}

// ---------------------------------------------------------------------------
// Face
// ---------------------------------------------------------------------------

export function eye(cx, cy, kind, side, ch, D) {
  const O = ch.lash ?? ch.outline;
  const s = side === "L" ? -1 : 1;
  const [irisDark, irisMid, irisLight] = ch.iris ?? ["#2B2E6B", "#5865F2", "#A5B4FF"];
  const lash = stroke(`M${cx - s * 26},${cy - 2} C${cx - s * 22},${cy - 34} ${cx + s * 20},${cy - 37} ${cx + s * 28},${cy - 10} L${cx + s * 37},${cy - 19}`, O, 7);
  const white = el("ellipse", { cx, cy, rx: 24, ry: 30, fill: "#FFFFFF" });
  const iris = () => {
    const grad = D.linear([[0, irisDark], [0.55, irisMid], [1, irisLight]]);
    return [
      el("ellipse", { cx, cy: cy + 4, rx: 20, ry: 26, fill: grad }),
      el("ellipse", { cx, cy: cy + 6, rx: 9, ry: 13, fill: irisDark }),
      el("ellipse", { cx: cx - 7, cy: cy - 6, rx: 8, ry: 9, fill: "#FFFFFF" }),
      el("circle", { cx: cx + 8, cy: cy + 15, r: 3.6, fill: "#FFFFFF" }),
    ];
  };
  const lower = stroke(`M${cx - 9},${cy + 31} Q${cx},${cy + 34} ${cx + 9},${cy + 31}`, O, 3, { cut: false });
  switch (kind) {
    case "happy":
      return stroke(`M${cx - 22},${cy + 8} Q${cx},${cy - 20} ${cx + 22},${cy + 8}`, O, 7.5);
    case "closed":
      return stroke(`M${cx - 22},${cy + 2} Q${cx},${cy + 16} ${cx + 22},${cy + 2}`, O, 7);
    case "squint":
      return stroke(`M${cx - s * 16},${cy - 15} L${cx + s * 14},${cy} L${cx - s * 16},${cy + 15}`, O, 7.5);
    case "surprised":
      return [
        el("ellipse", { cx, cy, rx: 22, ry: 28, fill: "#FFFFFF", stroke: O, "stroke-width": 5 }),
        el("circle", { cx, cy: cy + 2, r: 7.5, fill: O }),
      ];
    case "star":
      return [
        white,
        el("polygon", { points: starPts(cx, cy + 4, 21, 9), fill: "#FFD23F", stroke: "#E39B00", "stroke-width": 2.5, "stroke-linejoin": "round" }),
        el("circle", { cx: cx - 6, cy: cy - 2, r: 4.5, fill: "#FFFFFF" }),
        lash,
        lower,
      ];
    case "heart":
      return [white, el("path", { d: heartD(cx, cy + 4, 21), fill: "#FF4F8B", stroke: "#D61F69", "stroke-width": 2.5 }), el("circle", { cx: cx - 7, cy: cy - 3, r: 4.5, fill: "#FFFFFF" }), lash];
    case "determined": {
      const lid = `M${cx - 32},${cy - 44} L${cx + 32},${cy - 44} L${cx + s * 32},${cy - (s > 0 ? 20 : 4)} L${cx - s * 32},${cy - (s > 0 ? 4 : 20)}Z`;
      return [
        white,
        ...iris(),
        el("path", { d: lid, fill: ch.skin, cut: false }),
        stroke(`M${cx - s * 28},${cy - 4} L${cx + s * 30},${cy - 19}`, O, 7),
        lower,
      ];
    }
    case "teary":
      return [
        white,
        ...iris(),
        el("circle", { cx: cx + 6, cy: cy - 10, r: 5, fill: "#FFFFFF" }),
        lash,
        stroke(`M${cx + s * 4},${cy + 28} Q${cx + s * 12},${cy + 60} ${cx + s * 2},${cy + 96}`, ch.outline, 17),
        stroke(`M${cx + s * 4},${cy + 28} Q${cx + s * 12},${cy + 60} ${cx + s * 2},${cy + 96}`, "#9EDBFF", 11),
      ];
    default:
      return [white, ...iris(), lash, lower];
  }
}

export function brows(kind, ch) {
  if (!kind || kind === "none") return null;
  const c = ch.brow ?? ch.outline;
  const y = EYE_Y;
  const one = (cx, s) => {
    if (kind === "angry") return stroke(`M${cx - s * 22},${y - 54} L${cx + s * 18},${y - 40}`, c, 7);
    if (kind === "worried") return stroke(`M${cx - s * 22},${y - 42} L${cx + s * 18},${y - 54}`, c, 7);
    return stroke(`M${cx - 18},${y - 48} Q${cx},${y - 58} ${cx + 18},${y - 48}`, c, 6);
  };
  return [one(X - EYE_DX, -1), one(X + EYE_DX, 1)];
}

export function mouth(kind, ch) {
  const x = X;
  const y = MOUTH_Y;
  const O = ch.outline;
  const dark = "#6B1E2E";
  const tongue = (ty = 20) => el("path", { d: `M${x - 11},${y + ty} Q${x},${y + ty - 12} ${x + 11},${y + ty} Q${x},${y + ty + 7} ${x - 11},${y + ty}Z`, fill: "#FF7B8E", cut: false });
  switch (kind) {
    case "grin":
      return [
        el("path", { d: `M${x - 22},${y - 6} Q${x},${y - 2} ${x + 22},${y - 6} Q${x + 18},${y + 25} ${x},${y + 27} Q${x - 18},${y + 25} ${x - 22},${y - 6}Z`, fill: dark, stroke: O, "stroke-width": 4.5, "stroke-linejoin": "round" }),
        tongue(21),
        el("path", { d: `M${x - 18},${y - 4} Q${x},${y} ${x + 18},${y - 4} L${x + 15},${y + 3} Q${x},${y + 6} ${x - 15},${y + 3}Z`, fill: "#FFFFFF", cut: false }),
      ];
    case "shout":
      return [el("ellipse", { cx: x, cy: y + 8, rx: 18, ry: 22, fill: dark, stroke: O, "stroke-width": 4.5 }), tongue(22)];
    case "o":
      return el("ellipse", { cx: x, cy: y + 4, rx: 8, ry: 10, fill: dark, stroke: O, "stroke-width": 4 });
    case "cat":
      return stroke(`M${x - 17},${y} Q${x - 9},${y + 11} ${x},${y + 1} Q${x + 9},${y + 11} ${x + 17},${y}`, O, 4.5);
    case "smirk":
      return stroke(`M${x - 14},${y + 5} Q${x + 2},${y + 11} ${x + 17},${y - 5}`, O, 5);
    case "flat":
      return stroke(`M${x - 11},${y + 3} L${x + 11},${y + 3}`, O, 5);
    case "frown":
      return stroke(`M${x - 13},${y + 9} Q${x},${y - 1} ${x + 13},${y + 9}`, O, 5);
    case "wobble":
      return stroke(`M${x - 20},${y + 4} Q${x - 13},${y - 5} ${x - 7},${y + 4} Q${x},${y + 13} ${x + 7},${y + 4} Q${x + 13},${y - 5} ${x + 20},${y + 4}`, O, 4.5);
    case "teeth":
      return [
        el("rect", { x: x - 21, y: y - 5, width: 42, height: 20, rx: 9, fill: "#FFFFFF", stroke: O, "stroke-width": 4.5 }),
        stroke(`M${x - 18},${y + 5} L${x + 18},${y + 5}`, O, 2.5, { cut: false }),
      ];
    case "blep":
      return [
        el("path", { d: `M${x - 3},${y + 4} Q${x + 6},${y + 26} ${x + 15},${y + 4}Z`, fill: "#FF7B8E", stroke: O, "stroke-width": 4 }),
        stroke(`M${x - 15},${y} Q${x},${y + 9} ${x + 15},${y}`, O, 4.5),
      ];
    default:
      return stroke(`M${x - 14},${y - 2} Q${x},${y + 12} ${x + 14},${y - 2}`, O, 5);
  }
}

export function blush(level = 1) {
  if (!level) return null;
  const out = [];
  for (const cx of [X - 86, X + 86]) {
    out.push(el("ellipse", { cx, cy: 308, rx: 22, ry: 11, fill: "#FF7F9F", opacity: level > 1 ? 0.7 : 0.5, cut: false }));
    if (level > 1) for (let i = -1; i <= 1; i++) out.push(stroke(`M${cx + i * 11 - 4},${314} L${cx + i * 11 + 4},${302}`, "#F0517E", 3, { cut: false }));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Shapes and emotes
// ---------------------------------------------------------------------------

export function starPts(cx, cy, outer, inner, n = 5) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) pts.push(polar([cx, cy], i % 2 ? inner : outer, -Math.PI / 2 + (i * Math.PI) / n));
  return pts.map(pt).join(" ");
}

export function heartD(x, y, s) {
  return `M${x},${y + s * 0.85} C${x - s * 1.35},${y + s * 0.05} ${x - s * 0.95},${y - s * 0.95} ${x},${y - s * 0.32} C${x + s * 0.95},${y - s * 0.95} ${x + s * 1.35},${y + s * 0.05} ${x},${y + s * 0.85}Z`;
}

export function sparkleD(x, y, r) {
  const k = r * 0.22;
  return `M${x},${y - r} Q${x + k},${y - k} ${x + r},${y} Q${x + k},${y + k} ${x},${y + r} Q${x - k},${y + k} ${x - r},${y} Q${x - k},${y - k} ${x},${y - r}Z`;
}

export const fx = {
  sparkle: (x, y, r = 18, color = "#FFD23F", O = "#1D1A2E") => el("path", { d: sparkleD(x, y, r), fill: color, stroke: O, "stroke-width": 4, "stroke-linejoin": "round" }),
  star: (x, y, r = 16, color = "#FFD23F", O = "#1D1A2E") => el("polygon", { points: starPts(x, y, r, r * 0.45), fill: color, stroke: O, "stroke-width": 4, "stroke-linejoin": "round" }),
  heart: (x, y, s = 16, color = "#FF4F8B", O = "#1D1A2E", rot = 0) =>
    el("path", { d: heartD(x, y, s), fill: color, stroke: O, "stroke-width": 4, "stroke-linejoin": "round", transform: rot ? `rotate(${rot} ${x} ${y})` : undefined }),
  sweat: (x, y, s = 1, O = "#1D1A2E") =>
    g(
      { transform: `translate(${x} ${y}) scale(${s})` },
      el("path", { d: "M0,-30 C10,-14 20,0 20,12 C20,25 10,32 0,32 C-10,32 -20,25 -20,12 C-20,0 -10,-14 0,-30Z", fill: "#9EDBFF", stroke: O, "stroke-width": 4 }),
      el("ellipse", { cx: -7, cy: 12, rx: 4, ry: 7, fill: "#FFFFFF", cut: false }),
    ),
  vein: (x, y, s = 1, color = "#F0384F") =>
    g(
      { transform: `translate(${x} ${y}) scale(${s})` },
      ...[0, 90, 180, 270].map((r) => stroke("M6,-22 Q4,-8 22,-6", color, 7, { transform: `rotate(${r})` })),
    ),
  note: (x, y, s = 1, color = "#7C5CFF", O = "#1D1A2E") =>
    g(
      { transform: `translate(${x} ${y}) scale(${s})` },
      el("path", { d: "M8,-30 L8,8 M8,-30 Q24,-26 26,-12", fill: "none", stroke: O, "stroke-width": 11, "stroke-linecap": "round" }),
      el("ellipse", { cx: -2, cy: 10, rx: 13, ry: 10, fill: O, transform: "rotate(-20 -2 10)" }),
      el("path", { d: "M8,-30 L8,8 M8,-30 Q24,-26 26,-12", fill: "none", stroke: color, "stroke-width": 5, "stroke-linecap": "round" }),
      el("ellipse", { cx: -2, cy: 10, rx: 9, ry: 6.5, fill: color, transform: "rotate(-20 -2 10)" }),
    ),
  zzz: (x, y, s = 1, color = "#7C5CFF", O = "#1D1A2E") =>
    g(
      { transform: `translate(${x} ${y}) scale(${s})` },
      ...[
        [0, 0, 1],
        [30, -34, 0.75],
        [54, -60, 0.55],
      ].flatMap(([dx, dy, k]) => {
        const d = `M${dx - 14 * k},${dy - 14 * k} L${dx + 14 * k},${dy - 14 * k} L${dx - 14 * k},${dy + 14 * k} L${dx + 14 * k},${dy + 14 * k}`;
        return [stroke(d, O, 13 * k + 4), stroke(d, color, 7 * k)];
      }),
    ),
  flame: (x, y, s = 1, D, O = "#1D1A2E") =>
    g(
      { transform: `translate(${x} ${y}) scale(${s})` },
      el("path", {
        d: "M0,40 C-34,40 -42,10 -28,-14 C-22,-4 -16,0 -12,-2 C-18,-26 -6,-52 14,-64 C10,-40 34,-28 34,0 C34,24 22,40 0,40Z",
        fill: D.linear([[0, "#FFE066"], [0.6, "#FF8A00"], [1, "#FF3D2E"]], { x1: 0, y1: 1, x2: 0, y2: 0 }),
        stroke: O,
        "stroke-width": 5,
        "stroke-linejoin": "round",
      }),
      el("path", { d: "M0,32 C-14,32 -18,18 -10,6 C-4,12 4,8 4,-6 C14,4 18,14 16,22 C14,28 8,32 0,32Z", fill: "#FFF3B0", cut: false }),
    ),
  /** Short motion/speed strokes, each [x1,y1,x2,y2]. */
  lines: (segs, O = "#1D1A2E", w = 7) => segs.map(([a, b, c, d]) => stroke(`M${a},${b} L${c},${d}`, O, w)),
  shock: (cx, cy, r1, r2, n = 7, from = -2.6, to = -0.5, O = "#1D1A2E") => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / (n - 1);
      out.push(stroke(`M${pt(polar([cx, cy], r1, a))} L${pt(polar([cx, cy], r2, a))}`, O, 6));
    }
    return out;
  },
};

// ---------------------------------------------------------------------------
// Assembly
// ---------------------------------------------------------------------------

function cape(ch, pose, D) {
  const flow = pose.capeFlow ?? 0;
  const lift = pose.capeLift ?? 0;
  const L = [262, 368];
  const R = [378, 368];
  const hemY = 610 - lift * 130;
  const spread = 140 + Math.abs(flow) * 30;
  const bx = flow * 150;
  const hl = [320 - spread + bx, hemY - (flow < 0 ? 60 * -flow : 0)];
  const hr = [320 + spread + bx, hemY - (flow > 0 ? 60 * flow : 0)];
  const mid = [320 + bx * 1.05, hemY + 26 - lift * 10];
  const d = `M${pt(L)} C${L[0] - 50},${430} ${hl[0] + 30},${hl[1] - 120} ${pt(hl)} Q${(hl[0] + mid[0]) / 2},${mid[1] + 6} ${pt(mid)} Q${(hr[0] + mid[0]) / 2},${mid[1] + 6} ${pt(hr)} C${hr[0] - 30},${hr[1] - 120} ${R[0] + 50},${430} ${pt(R)}Z`;
  const inner = `M${pt(lerp(L, hl, 0.15))} C${L[0] - 20},${450} ${hl[0] + 46},${hl[1] - 90} ${pt(lerp(hl, mid, 0.25))} Q${mid[0]},${mid[1] - 10} ${pt(lerp(hr, mid, 0.25))} C${hr[0] - 46},${hr[1] - 90} ${R[0] + 20},${450} ${pt(lerp(R, hr, 0.15))}Z`;
  return g(
    {},
    el("path", { d, fill: ch.cape.color, stroke: ch.outline, "stroke-width": ch.ol, "stroke-linejoin": "round" }),
    ch.cape.lining ? el("path", { d: inner, fill: ch.cape.lining, cut: false }) : null,
    ch.cape.pattern ? el("path", { d: inner, fill: ch.cape.pattern(D), cut: false }) : null,
  );
}

export function head(ch, ex, D) {
  const { cx, cy, rx, ry } = HEAD;
  return g(
    {},
    ch.headBack ? ch.headBack(D, ex) : null,
    ch.noEars ? null : el("ellipse", { cx: cx - 126, cy: cy + 22, rx: 18, ry: 22, fill: ch.skin, stroke: ch.outline, "stroke-width": ch.ol }),
    ch.noEars ? null : el("ellipse", { cx: cx + 126, cy: cy + 22, rx: 18, ry: 22, fill: ch.skin, stroke: ch.outline, "stroke-width": ch.ol }),
    el("ellipse", { cx, cy, rx, ry, fill: ch.skin, stroke: ch.outline, "stroke-width": ch.ol }),
    // soft shade along the bottom of the face
    el("path", { d: `M${cx - 96},${cy + 86} Q${cx},${cy + 132} ${cx + 96},${cy + 86} Q${cx},${cy + 112} ${cx - 96},${cy + 86}Z`, fill: ch.skinShade ?? "#000", opacity: ch.skinShade ? 0.9 : 0.06, cut: false }),
    blush(ex.blush ?? 1),
    ch.mask
      ? ch.mask(D, ex)
      : [eye(X - EYE_DX, EYE_Y, ex.eyesL ?? ex.eyes ?? "open", "L", ch, D), eye(X + EYE_DX, EYE_Y, ex.eyesR ?? ex.eyes ?? "open", "R", ch, D)],
    brows(ex.brows, ch),
    ch.noMouth ? null : mouth(ex.mouth ?? "smile", ch),
    ch.hairFront ? ch.hairFront(D, ex) : null,
    ch.headFront ? ch.headFront(D, ex) : null,
  );
}

/** Builds a full posed character. */
export function chibi(ch, pose, D) {
  const ex = pose.expr ?? {};
  const arms = ["L", "R"].map((side) => ({ side, spec: { ...DEFAULT_ARMS[side], ...(pose.arms?.[side] ?? {}) } }));
  const legs = ["L", "R"].map((side) => ({ side, spec: { ...DEFAULT_LEGS[side], ...(pose.legs?.[side] ?? {}) } }));
  const drawArm = ({ side, spec }) => [spec.holds ? spec.holds(D, ch) : null, arm(side, spec, ch), spec.over ? spec.over(D, ch) : null];
  const body = g(
    { transform: pose.tilt ? `rotate(${pose.tilt} 320 470)` : undefined },
    pose.fxBack ? pose.fxBack(D, ch) : null,
    ch.cape ? cape(ch, pose, D) : null,
    ch.hairBack ? ch.hairBack(D, ex) : null,
    ch.backItem ? ch.backItem(D, pose) : null,
    arms.filter((a) => !a.spec.front).map(drawArm),
    legs.map(({ side, spec }) => leg(side, spec, ch)),
    ch.lower ? ch.lower(D, pose) : null,
    torso(ch, D),
    ch.neck ? ch.neck(D, pose) : null,
    g({ transform: pose.headTilt ? `rotate(${pose.headTilt} 320 372)` : undefined }, head(ch, ex, D)),
    arms.filter((a) => a.spec.front).map(drawArm),
    pose.items ? pose.items(D, ch) : null,
  );
  return g({}, body, pose.fx ? pose.fx(D, ch) : null);
}
