/**
 * Gaming collection: original fantasy adventurers and a mascot.
 * Shared look: chunky dark line, saturated colours, a signature item each.
 */
import { fx, sparkleD } from "./chibi.mjs";
import { blobPath, el, g, polar, pt } from "./svg.mjs";

const O = "#22172E";
const stroke = (d, color, w, extra = {}) => el("path", { d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra });
const shape = (d, fill, w = 6.5, extra = {}) => el("path", { d, fill, stroke: O, "stroke-width": w, "stroke-linejoin": "round", ...extra });
const base = { outline: O, ol: 7 };

/** A sword whose grip sits at `hand`, pointing at angle `a` (radians). */
function sword(hand, a, len = 190) {
  return (D) => {
    const steel = D.linear([[0, "#FFFFFF"], [0.5, "#D5DCE8"], [1, "#9AA6BB"]], { x1: 0, y1: 0, x2: 1, y2: 0 });
    const guard = polar(hand, 26, a);
    const tip = polar(hand, 26 + len, a);
    const pommel = polar(hand, -26, a);
    const n = a + Math.PI / 2;
    const bl = (p, w) => [polar(p, w, n), polar(p, -w, n)];
    const [g1, g2] = bl(guard, 15);
    const [t1, t2] = bl(polar(tip, -26, a), 12);
    return [
      el("path", { d: `M${pt(g1)} L${pt(t1)} L${pt(tip)} L${pt(t2)} L${pt(g2)}Z`, fill: steel, stroke: O, "stroke-width": 6, "stroke-linejoin": "round" }),
      stroke(`M${pt(guard)} L${pt(polar(tip, -30, a))}`, "#9AA6BB", 3, { cut: false }),
      stroke(`M${pt(polar(guard, 44, n))} L${pt(polar(guard, -44, n))}`, O, 22),
      stroke(`M${pt(polar(guard, 44, n))} L${pt(polar(guard, -44, n))}`, "#FFC93C", 10),
      stroke(`M${pt(guard)} L${pt(pommel)}`, O, 20),
      stroke(`M${pt(guard)} L${pt(pommel)}`, "#7A4A26", 9),
      el("circle", { cx: pommel[0], cy: pommel[1], r: 11, fill: "#FFC93C", stroke: O, "stroke-width": 5 }),
    ];
  };
}

// ---------------------------------------------------------------------------
// Sir Pip — tiny knight, big plume, bigger courage.
// ---------------------------------------------------------------------------
export const sirPip = {
  ...base,
  id: "sir-pip",
  name: "Sir Pip",
  blurb: "Tiny knight. Enormous plume. Zero fear.",
  skin: "#F6C9A6",
  skinShade: "#EBB38C",
  noEars: true,
  suit: "#C7D0DE",
  suitShade: "#9AA6BB",
  glove: { color: "#AAB5C8", from: 0.6 },
  boot: { color: "#AAB5C8", from: 0.48 },
  shoe: "#7D879B",
  iris: ["#1E3A6E", "#3B82F6", "#B4D0FF"],
  torsoDetail: () => [
    el("path", { d: "M286,356 L354,356 L362,478 L278,478Z", fill: "#2F6FE0" }),
    stroke("M286,356 L278,478 M354,356 L362,478", "#FFC93C", 5),
    el("rect", { x: 248, y: 446, width: 144, height: 15, fill: "#7A4A26" }),
    el("rect", { x: 310, y: 444, width: 20, height: 19, rx: 3, fill: "#FFC93C" }),
  ],
  torsoFront: () => el("polygon", { points: "320,386 338,408 320,430 302,408", fill: "#FFD23F", stroke: O, "stroke-width": 5, "stroke-linejoin": "round" }),
  headBack: () => [
    shape("M304,118 C284,44 362,8 438,40 C406,42 386,62 382,92 C408,72 448,82 462,112 C428,106 402,120 386,140Z", "#E63946"),
    stroke("M330,96 C350,60 390,46 420,48", "#FF7B86", 5, { cut: false }),
  ],
  headFront: (D) => {
    const metal = D.linear([[0, "#F4F7FC"], [0.45, "#C7D0DE"], [1, "#8E9AB0"]], { x1: 0.2, y1: 0, x2: 0.8, y2: 1 });
    return [
      el("path", {
        d: "M178,262 C174,140 240,94 320,94 C400,94 466,140 462,262 L464,334 C464,364 440,380 410,376 L230,376 C200,380 176,364 176,334Z M208,222 L432,222 Q446,222 444,236 L436,338 Q434,350 420,350 L220,350 Q206,350 204,338 L196,236 Q194,222 208,222Z",
        "fill-rule": "evenodd",
        fill: metal,
        stroke: O,
        "stroke-width": 7,
        "stroke-linejoin": "round",
      }),
      shape("M190,214 C214,150 426,150 450,214 L446,232 L194,232Z", "#AAB5C8", 6.5),
      ...[240, 280, 360, 400].map((x) => stroke(`M${x},${196} L${x},${222}`, O, 5)),
      stroke("M320,98 L320,150", "#8E9AB0", 6, { cut: false }),
      ...[[196, 300], [444, 300], [214, 360], [426, 360]].map(([x, y]) => el("circle", { cx: x, cy: y, r: 5, fill: "#8E9AB0", cut: false })),
    ];
  },
};

const shield = (cx, cy) => (D) => [
  shape(`M${cx - 58},${cy - 62} L${cx + 58},${cy - 62} L${cx + 56},${cy + 2} C${cx + 50},${cy + 50} ${cx + 18},${cy + 72} ${cx},${cy + 82} C${cx - 18},${cy + 72} ${cx - 50},${cy + 50} ${cx - 56},${cy + 2}Z`, D.linear([[0, "#4D8BFF"], [1, "#1F4FB8"]])),
  stroke(`M${cx - 44},${cy - 50} L${cx + 44},${cy - 50} L${cx + 43},${cy + 2} C${cx + 38},${cy + 40} ${cx + 14},${cy + 58} ${cx},${cy + 66} C${cx - 14},${cy + 58} ${cx - 38},${cy + 40} ${cx - 43},${cy + 2}Z`, "#FFC93C", 6, { cut: false }),
  el("polygon", { points: `${cx},${cy - 30} ${cx + 22},${cy + 4} ${cx},${cy + 38} ${cx - 22},${cy + 4}`, fill: "#FFD23F", stroke: O, "stroke-width": 5, "stroke-linejoin": "round" }),
];

export const sirPipPoses = [
  {
    id: "charge",
    label: "Charge!",
    arms: {
      R: { elbow: [406, 350], hand: [420, 296], kind: "fist", front: true, holds: sword([420, 296], -1.05) },
      L: { elbow: [250, 428], hand: [268, 444], kind: "fist", front: true, over: shield(250, 456) },
    },
    legs: { L: { knee: [272, 512], foot: [242, 540], shoeRot: -24 }, R: { knee: [356, 514], foot: [368, 560] } },
    expr: { eyes: "determined", brows: "angry", mouth: "shout", blush: 0 },
    fx: () => fx.lines([[132, 410, 92, 404], [124, 452, 80, 450], [134, 494, 96, 496]], O),
  },
  {
    id: "victory",
    label: "Victory",
    arms: {
      R: { elbow: [404, 322], hand: [414, 266], kind: "fist", front: true, holds: sword([414, 266], -Math.PI / 2 - 0.08, 200) },
      L: { elbow: [226, 440], hand: [258, 464], kind: "fist", front: true },
    },
    expr: { eyes: "happy", mouth: "grin", blush: 1 },
    fx: () => [fx.sparkle(462, 40, 22), fx.sparkle(366, 26, 13, "#FFFFFF", O), fx.sparkle(476, 104, 10, "#FFFFFF", O)],
  },
];

// ---------------------------------------------------------------------------
// Mira — star mage with a bent hat and a crystal staff.
// ---------------------------------------------------------------------------
function staff(top, bottom) {
  return (D) => {
    const gem = D.linear([[0, "#FFE3FB"], [0.5, "#E879F9"], [1, "#7C3AED"]]);
    return [
      el("circle", { cx: top[0], cy: top[1] - 16, r: 58, fill: D.radial([[0, "#F5B5FF", 0.75], [1, "#E879F9", 0]]), cut: false }),
      stroke(`M${pt(top)} L${pt(bottom)}`, O, 20),
      stroke(`M${pt(top)} L${pt(bottom)}`, "#9A6B3F", 9),
      el("path", { d: `M${top[0]},${top[1] - 54} L${top[0] + 22},${top[1] - 16} L${top[0]},${top[1] + 10} L${top[0] - 22},${top[1] - 16}Z`, fill: gem, stroke: O, "stroke-width": 6, "stroke-linejoin": "round" }),
      stroke(`M${top[0] - 26},${top[1] + 2} Q${top[0]},${top[1] + 20} ${top[0] + 26},${top[1] + 2}`, O, 12),
      stroke(`M${top[0] - 26},${top[1] + 2} Q${top[0]},${top[1] + 20} ${top[0] + 26},${top[1] + 2}`, "#FFC93C", 5),
    ];
  };
}

export const mira = {
  ...base,
  id: "mira",
  name: "Mira",
  blurb: "Casts sparkles first, asks questions later.",
  skin: "#FFDCC8",
  skinShade: "#F5C3A9",
  suit: "#7A3FD1",
  suitShade: "#5E2DAA",
  armW: 33,
  cuff: { color: "#FFC93C", from: 0.74 },
  legColor: "#2A1F3D",
  shoe: "#5E2DAA",
  iris: ["#7A2E0B", "#FF8A3D", "#FFD8B4"],
  brow: "#B7A6E8",
  hairBack: () => shape("M172,250 C164,150 236,104 320,104 C404,104 476,150 468,250 L480,456 C450,486 404,480 386,458 L254,458 C236,480 190,486 160,456Z", "#E9E2FF"),
  hairFront: () => shape("M190,262 C184,206 214,182 252,176 L264,220 L288,178 L320,176 L332,216 L352,176 L384,178 L394,220 L404,182 C432,190 454,214 450,262 C440,236 424,224 408,220 Q320,204 232,220 C216,226 200,240 190,262Z", "#E9E2FF"),
  headFront: () => [
    el("ellipse", { cx: 320, cy: 178, rx: 196, ry: 40, fill: "#5E2DAA", stroke: O, "stroke-width": 7 }),
    shape("M226,174 C238,92 290,30 362,6 C394,-4 424,8 434,28 C404,20 384,36 376,62 C362,112 392,152 414,174Z", "#7A3FD1", 7),
    shape("M228,160 Q320,186 412,160 L414,180 Q320,206 226,180Z", "#FFC93C", 5),
    el("polygon", { points: starPoly(300, 110, 14, 6), fill: "#FFD23F", stroke: O, "stroke-width": 4, "stroke-linejoin": "round" }),
    el("polygon", { points: starPoly(352, 66, 9, 4), fill: "#FFFFFF", stroke: O, "stroke-width": 3.5, "stroke-linejoin": "round" }),
  ],
  lower: () => [
    shape("M254,452 L386,452 L416,548 Q320,566 224,548Z", "#7A3FD1"),
    stroke("M226,540 Q320,558 414,540", "#FFC93C", 6, { cut: false }),
  ],
  torsoDetail: () => [
    stroke("M290,356 L320,402 L350,356", "#FFC93C", 6),
    el("rect", { x: 248, y: 446, width: 144, height: 14, fill: "#FFC93C" }),
  ],
  torsoFront: () => el("polygon", { points: starPoly(320, 453, 14, 6), fill: "#FFFFFF", stroke: O, "stroke-width": 4, "stroke-linejoin": "round" }),
};

function starPoly(cx, cy, r1, r2) {
  return Array.from({ length: 10 }, (_, i) => pt(polar([cx, cy], i % 2 ? r2 : r1, -Math.PI / 2 + (i * Math.PI) / 5))).join(" ");
}

export const miraPoses = [
  {
    id: "cast",
    label: "Spellcast",
    arms: {
      R: { elbow: [418, 390], hand: [452, 364], kind: "fist", front: true, holds: staff([492, 220], [408, 528]) },
      L: { elbow: [228, 400], hand: [192, 370], kind: "open", front: true },
    },
    expr: { eyesL: "open", eyesR: "happy", mouth: "grin", blush: 1 },
    fx: () => [
      stroke("M178,346 C130,320 120,270 150,240 C176,214 214,226 210,256", "#E879F9", 6, { cut: false, opacity: 0.8 }),
      fx.star(140, 236, 16, "#FFD23F", O),
      fx.sparkle(112, 312, 14, "#F5B5FF", O),
      fx.sparkle(214, 210, 10, "#FFFFFF", O),
    ],
  },
  {
    id: "potion",
    label: "Potion",
    arms: {
      L: {
        elbow: [236, 396],
        hand: [234, 340],
        kind: "fist",
        front: true,
        holds: (D) => [
          el("circle", { cx: 234, cy: 296, r: 34, fill: D.linear([[0, "#FFD1F0"], [0.45, "#FF6FCF"], [1, "#C2189B"]]), stroke: O, "stroke-width": 6 }),
          el("rect", { x: 222, y: 244, width: 24, height: 30, fill: "#F2F0FF", stroke: O, "stroke-width": 5 }),
          el("rect", { x: 218, y: 232, width: 32, height: 16, rx: 5, fill: "#B07A4A", stroke: O, "stroke-width": 5 }),
          el("ellipse", { cx: 222, cy: 288, rx: 9, ry: 6, fill: "#FFFFFF", opacity: 0.8, cut: false }),
          el("circle", { cx: 214, cy: 206, r: 8, fill: "#FFD1F0", stroke: O, "stroke-width": 4 }),
          el("circle", { cx: 246, cy: 186, r: 11, fill: "#FFD1F0", stroke: O, "stroke-width": 4 }),
          el("circle", { cx: 224, cy: 160, r: 6, fill: "#FFD1F0", stroke: O, "stroke-width": 3.5 }),
        ],
      },
      R: { elbow: [408, 420], hand: [414, 442], kind: "fist", holds: staff([424, 176], [410, 556]) },
    },
    expr: { eyes: "open", mouth: "cat", blush: 1 },
  },
];

// ---------------------------------------------------------------------------
// Kit — hooded ranger with a bow.
// ---------------------------------------------------------------------------
export const kit = {
  ...base,
  id: "kit",
  name: "Kit",
  blurb: "Never misses. Mostly never misses.",
  skin: "#EDB68C",
  skinShade: "#DE9F73",
  noEars: true,
  suit: "#3FA35F",
  suitShade: "#2E8048",
  glove: { color: "#8B5A2B", from: 0.64 },
  legColor: "#6B4A2E",
  boot: { color: "#8B5A2B", from: 0.42 },
  shoe: "#5A3A1E",
  iris: ["#1E5A2E", "#3FBF6F", "#BFF5D2"],
  backItem: () => [
    g(
      { transform: "rotate(24 416 360)" },
      el("rect", { x: 392, y: 300, width: 46, height: 120, rx: 10, fill: "#8B5A2B", stroke: O, "stroke-width": 6 }),
      ...[402, 416, 430].flatMap((x, i) => [
        stroke(`M${x},300 L${x},${262 - i * 6}`, O, 9),
        el("path", { d: `M${x - 9},${270 - i * 6} L${x},${246 - i * 6} L${x + 9},${270 - i * 6}Z`, fill: "#E63946", stroke: O, "stroke-width": 4, "stroke-linejoin": "round" }),
      ]),
    ),
  ],
  headBack: () => shape("M164,334 C146,196 208,104 300,94 C366,88 432,62 476,34 C454,90 474,170 476,334 C474,366 444,384 410,380 L230,380 C196,384 166,366 164,334Z", "#2F8A4E", 7),
  hairFront: () => shape("M210,204 Q234,158 292,150 L282,196 L312,156 L322,198 L350,154 L360,196 Q406,174 430,204 Q408,146 320,138 Q232,146 210,204Z", "#F28C38", 5.5),
  headFront: () => [
    stroke("M198,340 C176,200 238,128 320,128 C402,128 464,200 442,340", O, 40),
    stroke("M198,340 C176,200 238,128 320,128 C402,128 464,200 442,340", "#2F8A4E", 26),
    stroke("M214,330 C196,214 250,150 320,150 C390,150 444,214 426,330", "#23703E", 5, { cut: false }),
  ],
  torsoDetail: () => [
    stroke("M292,356 L320,392 L348,356", "#2E8048", 5),
    el("rect", { x: 248, y: 444, width: 144, height: 16, fill: "#7A4A26" }),
    el("rect", { x: 308, y: 442, width: 24, height: 20, rx: 4, fill: "#FFC93C" }),
  ],
  torsoFront: () => el("path", { d: "M320,368 C334,372 340,384 334,394 C326,390 318,382 320,368Z", fill: "#9BE37A", stroke: O, "stroke-width": 4 }),
};

export const kitPoses = [
  {
    id: "aim",
    label: "Take aim",
    arms: {
      L: {
        elbow: [214, 396],
        hand: [180, 394],
        kind: "fist",
        front: true,
        holds: () => [
          stroke("M190,282 Q112,394 190,506", O, 20),
          stroke("M190,282 Q112,394 190,506", "#9A6B3F", 9),
          stroke("M190,282 L306,388 L190,506", O, 3),
        ],
        over: () => [
          stroke("M306,388 L120,394", O, 13),
          stroke("M306,388 L120,394", "#C9A27A", 6),
          el("path", { d: "M128,380 L96,394 L128,408Z", fill: "#D5DCE8", stroke: O, "stroke-width": 5, "stroke-linejoin": "round" }),
          el("path", { d: "M300,380 L326,370 L320,392Z", fill: "#E63946", stroke: O, "stroke-width": 4, "stroke-linejoin": "round" }),
        ],
      },
      R: { elbow: [420, 378], hand: [312, 390], kind: "fist", front: true },
    },
    expr: { eyesL: "determined", eyesR: "closed", brows: "angry", mouth: "flat", blush: 0 },
    fx: () => fx.lines([[70, 360, 40, 356], [66, 430, 34, 434]], O, 6),
  },
  {
    id: "victory",
    label: "Bullseye!",
    arms: {
      R: {
        elbow: [424, 364],
        hand: [458, 314],
        kind: "fist",
        front: true,
        holds: () => [stroke("M470,196 Q546,314 470,432", O, 20), stroke("M470,196 Q546,314 470,432", "#9A6B3F", 9), stroke("M470,196 L470,432", O, 3)],
      },
      L: { elbow: [234, 398], hand: [206, 354], kind: "peace", front: true },
    },
    expr: { eyes: "happy", mouth: "grin", blush: 1 },
    fx: () => [fx.sparkle(540, 190, 16), fx.sparkle(160, 296, 12, "#9BE37A", O)],
  },
];

// ---------------------------------------------------------------------------
// Bloop — the slime mascot.
// ---------------------------------------------------------------------------
function slimeFace(cx, cy, kind) {
  const eyes =
    kind === "sleepy"
      ? [stroke(`M${cx - 54},${cy} Q${cx - 38},${cy + 12} ${cx - 22},${cy}`, O, 7), stroke(`M${cx + 22},${cy} Q${cx + 38},${cy + 12} ${cx + 54},${cy}`, O, 7)]
      : [cx - 38, cx + 38].flatMap((x) => [
          el("ellipse", { cx: x, cy, rx: 15, ry: 21, fill: O }),
          el("ellipse", { cx: x - 5, cy: cy - 8, rx: 6, ry: 7, fill: "#FFFFFF", cut: false }),
          el("circle", { cx: x + 5, cy: cy + 9, r: 3, fill: "#FFFFFF", cut: false }),
        ]);
  const mouth =
    kind === "sleepy"
      ? el("ellipse", { cx, cy: cy + 34, rx: 9, ry: 7, fill: "#7A1F3D", stroke: O, "stroke-width": 4 })
      : [el("path", { d: `M${cx - 22},${cy + 22} Q${cx},${cy + 26} ${cx + 22},${cy + 22} Q${cx + 16},${cy + 50} ${cx},${cy + 50} Q${cx - 16},${cy + 50} ${cx - 22},${cy + 22}Z`, fill: "#7A1F3D", stroke: O, "stroke-width": 5, "stroke-linejoin": "round" }), el("ellipse", { cx, cy: cy + 42, rx: 9, ry: 5, fill: "#FF7B8E", cut: false })];
  return [
    ...eyes,
    mouth,
    el("ellipse", { cx: cx - 72, cy: cy + 26, rx: 20, ry: 11, fill: "#FF7F9F", opacity: 0.55, cut: false }),
    el("ellipse", { cx: cx + 72, cy: cy + 26, rx: 20, ry: 11, fill: "#FF7F9F", opacity: 0.55, cut: false }),
  ];
}

function slime(D, { w, h, top, face, crownTilt = -14 }) {
  const cx = 320;
  const bottom = 560;
  const body = blobPath([
    [cx, top],
    [cx + w * 0.42, top + h * 0.18],
    [cx + w * 0.52, top + h * 0.62],
    [cx + w * 0.4, bottom],
    [cx, bottom + 8],
    [cx - w * 0.4, bottom],
    [cx - w * 0.52, top + h * 0.62],
    [cx - w * 0.42, top + h * 0.18],
  ]);
  const jelly = D.radial([[0, "#D2FFF0"], [0.45, "#6EE7B7"], [1, "#1FAE7E"]], { cx: 0.38, cy: 0.3, r: 0.8 });
  return [
    shape(`M${cx},${top + 4} C${cx - 4},${top - 30} ${cx - 30},${top - 46} ${cx - 50},${top - 40} C${cx - 40},${top - 20} ${cx - 22},${top - 6} ${cx},${top + 4}Z`, "#4ADE80", 6),
    shape(`M${cx},${top + 4} C${cx + 6},${top - 26} ${cx + 34},${top - 40} ${cx + 56},${top - 30} C${cx + 44},${top - 12} ${cx + 22},${top - 2} ${cx},${top + 4}Z`, "#86EFAC", 6),
    el("path", { d: body, fill: jelly, stroke: O, "stroke-width": 7, "stroke-linejoin": "round" }),
    el("ellipse", { cx: cx - w * 0.22, cy: top + h * 0.22, rx: w * 0.1, ry: h * 0.07, fill: "#FFFFFF", opacity: 0.85, transform: `rotate(-28 ${cx - w * 0.22} ${top + h * 0.22})`, cut: false }),
    el("circle", { cx: cx - w * 0.33, cy: top + h * 0.4, r: 7, fill: "#FFFFFF", opacity: 0.8, cut: false }),
    el("path", { d: `M${cx - w * 0.36},${bottom - 18} Q${cx},${bottom + 6} ${cx + w * 0.36},${bottom - 18}`, fill: "none", stroke: "#159468", "stroke-width": 6, opacity: 0.5, cut: false }),
    ...slimeFace(cx, top + h * 0.5, face),
    g(
      { transform: `rotate(${crownTilt} ${cx + w * 0.28} ${top + h * 0.12})` },
      shape(`M${cx + w * 0.28 - 30},${top + h * 0.12} L${cx + w * 0.28 - 34},${top + h * 0.12 - 40} L${cx + w * 0.28 - 14},${top + h * 0.12 - 22} L${cx + w * 0.28},${top + h * 0.12 - 46} L${cx + w * 0.28 + 14},${top + h * 0.12 - 22} L${cx + w * 0.28 + 34},${top + h * 0.12 - 40} L${cx + w * 0.28 + 30},${top + h * 0.12}Z`, D.linear([[0, "#FFE066"], [1, "#F4A900"]]), 6),
    ),
  ];
}

export const bloop = {
  collection: "gaming",
  character: { id: "bloop", name: "Bloop", blurb: "The bounciest guild mascot in the realm." },
  items: [
    {
      id: "bounce",
      label: "Boing!",
      draw: (D) =>
        g(
          {},
          slime(D, { w: 250, h: 300, top: 250, face: "happy" }),
          fx.lines([[180, 260, 160, 230], [460, 260, 480, 230], [320, 196, 320, 160]], O, 7),
          el("path", { d: sparkleD(470, 330, 18), fill: "#FFD23F", stroke: O, "stroke-width": 4 }),
        ),
    },
    {
      id: "sleepy",
      label: "Zzz",
      draw: (D) => g({}, slime(D, { w: 350, h: 190, top: 370, face: "sleepy", crownTilt: 18 }), fx.zzz(470, 330, 1, "#7C5CFF", O)),
    },
  ],
};
