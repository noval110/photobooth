/**
 * Superhero collection: original heroes with their own costumes, emblems and
 * silhouettes. No franchise designs, logos or likenesses.
 */
import { EYE_DX, EYE_Y, fx, X } from "./chibi.mjs";
import { el, g, polar, pt } from "./svg.mjs";

const O = "#1D1A2E";
const stroke = (d, color, w, extra = {}) => el("path", { d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra });

/** Hero lenses inside a mask; the lens shape carries the expression. */
function lenses(kind = "open", color = "#FFFFFF", line = O, glow) {
  const y = EYE_Y;
  const one = (cx, s) => {
    switch (kind) {
      case "happy":
        return el("path", { d: `M${cx - 27},${y + 8} Q${cx},${y - 24} ${cx + 27},${y + 8} Q${cx},${y - 5} ${cx - 27},${y + 8}Z`, fill: color, stroke: line, "stroke-width": 5, "stroke-linejoin": "round" });
      case "narrow":
        return el("path", { d: `M${cx - s * 30},${y - 4} L${cx + s * 29},${y - 17} C${cx + s * 33},${y + 6} ${cx + s * 8},${y + 16} ${cx - s * 26},${y + 10}Z`, fill: color, stroke: line, "stroke-width": 5, "stroke-linejoin": "round" });
      case "wide":
        return el("ellipse", { cx, cy: y, rx: 24, ry: 26, fill: color, stroke: line, "stroke-width": 5 });
      default:
        return el("path", { d: `M${cx - s * 28},${y + 9} C${cx - s * 26},${y - 21} ${cx + s * 16},${y - 29} ${cx + s * 30},${y - 7} C${cx + s * 33},${y + 14} ${cx + s * 2},${y + 23} ${cx - s * 28},${y + 9}Z`, fill: color, stroke: line, "stroke-width": 5, "stroke-linejoin": "round" });
    }
  };
  const out = [];
  if (glow) out.push(el("ellipse", { cx: X - EYE_DX, cy: y, rx: 44, ry: 30, fill: glow, cut: false }), el("ellipse", { cx: X + EYE_DX, cy: y, rx: 44, ry: 30, fill: glow, cut: false }));
  out.push(one(X - EYE_DX, -1), one(X + EYE_DX, 1));
  // tiny glint
  if (kind !== "happy") out.push(el("ellipse", { cx: X - EYE_DX - 8, cy: y - 4, rx: 6, ry: 4, fill: "#FFFFFF", opacity: 0.85, cut: false }), el("ellipse", { cx: X + EYE_DX - 8, cy: y - 4, rx: 6, ry: 4, fill: "#FFFFFF", opacity: 0.85, cut: false }));
  return out;
}

const HOOD_BACK = "M164,334 C146,196 214,100 320,98 C426,100 494,196 476,334 C474,366 444,384 410,380 L230,380 C196,384 166,366 164,334Z";
const RIM = "M198,340 C176,200 238,128 320,128 C402,128 464,200 442,340";

function hoodRim(color, shade, ol = 7, trim) {
  return [
    stroke(RIM, O, 26 + ol * 2),
    stroke(RIM, color, 26),
    stroke("M214,330 C196,214 250,150 320,150 C390,150 444,214 426,330", shade, 5, { cut: false, opacity: 0.8 }),
    trim ? stroke("M210,334 C192,212 248,146 320,146 C392,146 448,212 430,334", trim, 3.5, { cut: false }) : null,
  ];
}

// ---------------------------------------------------------------------------
// Threadrunner — teal suit, mustard hood, domino mask, hex-knot emblem.
// ---------------------------------------------------------------------------
export const threadrunner = {
  id: "threadrunner",
  name: "Threadrunner",
  blurb: "Swings across the city on glowing threads.",
  skin: "#B97A57",
  skinShade: "#9C6244",
  outline: O,
  ol: 7,
  noEars: true,
  suit: "#14B8A6",
  suitShade: "#0E8F82",
  glove: { color: "#FFC53D", from: 0.6 },
  boot: { color: "#FFC53D", from: 0.52 },
  shoe: "#E39A0B",
  torsoDetail: () => [
    el("path", { d: "M250,356 L390,356 L382,392 Q320,414 258,392Z", fill: "#2DD4BF" }),
    el("rect", { x: 248, y: 446, width: 144, height: 16, fill: "#FFC53D" }),
    stroke("M286,398 Q282,424 290,446", "#0E8F82", 4),
    stroke("M354,398 Q358,424 350,446", "#0E8F82", 4),
  ],
  torsoFront: () => {
    const c = [320, 410];
    const hex = Array.from({ length: 6 }, (_, i) => polar(c, 22, -Math.PI / 2 + (i * Math.PI) / 3));
    return [
      el("polygon", { points: hex.map(pt).join(" "), fill: "#FFC53D", stroke: O, "stroke-width": 5, "stroke-linejoin": "round" }),
      ...[0, 2, 4].map((i) => stroke(`M${pt(c)} L${pt(hex[i])}`, "#0E8F82", 4, { cut: false })),
      el("circle", { cx: c[0], cy: c[1], r: 5, fill: "#0E8F82", cut: false }),
    ];
  },
  headBack: () => el("path", { d: HOOD_BACK, fill: "#FFC53D", stroke: O, "stroke-width": 7, "stroke-linejoin": "round" }),
  mask: (D, ex) => [
    el("path", {
      d: "M190,264 C190,228 236,212 278,222 C300,227 310,236 320,236 C330,236 340,227 362,222 C404,212 450,228 450,264 C450,296 414,306 382,298 C360,293 344,282 320,282 C296,282 280,293 258,298 C226,306 190,296 190,264Z",
      fill: "#0F9E90",
      stroke: O,
      "stroke-width": 6,
      "stroke-linejoin": "round",
    }),
    ...lenses(ex.lens),
  ],
  hairFront: () => el("path", { d: "M214,196 Q236,156 294,150 L286,188 L314,154 L322,190 L350,152 L358,186 Q404,170 426,196 Q404,146 320,140 Q236,146 214,196Z", fill: "#2A1B14", stroke: O, "stroke-width": 5, "stroke-linejoin": "round" }),
  headFront: () => hoodRim("#FFC53D", "#E09A12"),
};

const thread = (from, to) => (D) => [
  stroke(`M${pt(from)} L${pt(to)}`, "#5EEAD4", 22, { cut: false, opacity: 0.35 }),
  stroke(`M${pt(from)} L${pt(to)}`, O, 13),
  stroke(`M${pt(from)} L${pt(to)}`, "#EFFFFC", 6),
  el("polygon", { points: Array.from({ length: 6 }, (_, i) => pt(polar(to, 17, (i * Math.PI) / 3))).join(" "), fill: "#FFC53D", stroke: O, "stroke-width": 5, "stroke-linejoin": "round" }),
];

export const threadrunnerPoses = [
  {
    id: "swing",
    label: "Swing",
    tilt: -6,
    arms: {
      R: { elbow: [398, 330], hand: [410, 268], kind: "fist", front: true, holds: thread([412, 262], [492, 46]) },
      L: { elbow: [220, 396], hand: [186, 364], kind: "open", front: true },
    },
    legs: { L: { knee: [276, 522], foot: [242, 540], shoeRot: -22 }, R: { knee: [352, 518], foot: [380, 552], shoeRot: 14 } },
    expr: { lens: "open", mouth: "grin", blush: 0 },
    fx: () => fx.lines([[128, 430, 168, 418], [118, 472, 162, 466], [136, 512, 174, 510]]),
  },
  {
    id: "landing",
    label: "Hero landing",
    arms: {
      L: { elbow: [220, 456], hand: [212, 540], kind: "fist" },
      R: { elbow: [428, 374], hand: [470, 334], kind: "open", front: true },
    },
    legs: { L: { knee: [236, 500], foot: [222, 560], shoeRot: -8 }, R: { knee: [408, 494], foot: [420, 560], shoeRot: 8 } },
    expr: { lens: "narrow", mouth: "smirk", blush: 0 },
    fx: () => [
      fx.lines([[150, 566, 112, 552], [166, 586, 126, 592], [278, 586, 300, 604]], O, 7),
      fx.star(176, 548, 15, "#FFFFFF"),
    ],
  },
  {
    id: "wave",
    label: "Hey there",
    arms: {
      L: { elbow: [226, 440], hand: [258, 464], kind: "fist", front: true },
      R: { elbow: [430, 362], hand: [470, 302], kind: "open", front: true },
    },
    expr: { lens: "happy", mouth: "grin", blush: 1 },
    fx: () => [fx.sparkle(512, 236, 20), fx.sparkle(484, 196, 12, "#5EEAD4"), stroke("M512,320 Q530,298 524,272", O, 6), stroke("M526,340 Q552,306 542,270", O, 6)],
  },
];

// ---------------------------------------------------------------------------
// Eclipse — navy & gold hooded vigilante with a crescent emblem and a lantern.
// ---------------------------------------------------------------------------
export const eclipse = {
  id: "eclipse",
  name: "Eclipse",
  blurb: "Keeps watch over the rooftops after dark.",
  skin: "#F1C7A6",
  skinShade: "#E2AE8C",
  outline: "#12131C",
  ol: 7,
  noEars: true,
  suit: "#262B47",
  suitShade: "#191D33",
  glove: { color: "#12131C", from: 0.6 },
  boot: { color: "#12131C", from: 0.5 },
  shoe: "#0B0C12",
  cape: { color: "#1A1D2E", lining: "#3A3F66" },
  torsoDetail: () => [
    stroke("M300,380 L298,476", "#C9A24A", 3),
    stroke("M340,380 L342,476", "#C9A24A", 3),
    el("rect", { x: 248, y: 446, width: 144, height: 14, fill: "#C9A24A" }),
  ],
  torsoFront: () => [
    el("circle", { cx: 320, cy: 412, r: 21, fill: "#E8C15A", stroke: "#12131C", "stroke-width": 5 }),
    el("circle", { cx: 329, cy: 405, r: 16, fill: "#262B47", cut: false }),
  ],
  neck: (D, pose) => {
    const flow = pose.scarf ?? 1;
    return [
      el("path", {
        d: `M372,370 C${400 + 40 * flow},${380} ${430 + 60 * flow},${410 - 10 * flow} ${450 + 70 * flow},${400 - 30 * flow} C${440 + 50 * flow},${430} ${410 + 30 * flow},${436} 380,${404}Z`,
        fill: "#C8323C",
        stroke: "#12131C",
        "stroke-width": 6,
        "stroke-linejoin": "round",
      }),
      el("path", { d: "M262,356 Q320,390 378,356 L384,378 Q320,416 256,378Z", fill: "#C8323C", stroke: "#12131C", "stroke-width": 6, "stroke-linejoin": "round" }),
      stroke("M268,370 Q320,398 372,370", "#9E2230", 3, { cut: false }),
    ];
  },
  headBack: () =>
    el("path", {
      d: "M164,334 C146,200 206,112 300,98 L320,72 L340,98 C434,112 494,200 476,334 C474,366 444,384 410,380 L230,380 C196,384 166,366 164,334Z",
      fill: "#2B3150",
      stroke: "#12131C",
      "stroke-width": 7,
      "stroke-linejoin": "round",
    }),
  mask: (D, ex) => [
    el("path", {
      d: "M190,262 C186,206 240,170 320,168 C400,170 454,206 450,262 C450,290 428,302 402,302 C374,302 354,292 338,302 L320,314 L302,302 C286,292 266,302 238,302 C212,302 190,290 190,262Z",
      fill: "#0E0F17",
      stroke: "#12131C",
      "stroke-width": 6,
      "stroke-linejoin": "round",
    }),
    stroke("M204,272 C214,292 236,298 262,294", "#C9A24A", 3, { cut: false }),
    stroke("M436,272 C426,292 404,298 378,294", "#C9A24A", 3, { cut: false }),
    ...lenses(ex.lens ?? "narrow", "#FFD56B", "#12131C", D.radial([[0, "#FFD56B", 0.55], [1, "#FFD56B", 0]])),
  ],
  hairFront: () => el("path", { d: "M236,190 C258,160 300,150 336,156 C318,166 300,182 292,204 C280,186 262,182 236,190Z", fill: "#E6E8F2", stroke: "#12131C", "stroke-width": 5, "stroke-linejoin": "round" }),
  headFront: () => hoodRim("#2B3150", "#1D2138", 7, "#C9A24A"),
};

const lantern = (cx, top) => (D) => {
  const glow = D.radial([[0, "#FFE38A", 0.85], [0.5, "#FFC93C", 0.35], [1, "#FFC93C", 0]]);
  const glass = D.radial([[0, "#FFFBE0"], [0.6, "#FFD86B"], [1, "#F2A81D"]]);
  const y = top;
  return [
    el("circle", { cx, cy: y + 74, r: 92, fill: glow, cut: false }),
    stroke(`M${cx - 16},${y + 18} Q${cx},${y - 16} ${cx + 16},${y + 18}`, "#12131C", 9),
    stroke(`M${cx - 16},${y + 18} Q${cx},${y - 16} ${cx + 16},${y + 18}`, "#C9A24A", 4),
    el("path", { d: `M${cx - 22},${y + 18} L${cx + 22},${y + 18} L${cx + 30},${y + 34} L${cx - 30},${y + 34}Z`, fill: "#C9A24A", stroke: "#12131C", "stroke-width": 5, "stroke-linejoin": "round" }),
    el("rect", { x: cx - 26, y: y + 34, width: 52, height: 72, rx: 10, fill: glass, stroke: "#12131C", "stroke-width": 5 }),
    stroke(`M${cx},${y + 36} L${cx},${y + 104}`, "#C9A24A", 4, { cut: false }),
    el("path", { d: `M${cx},${y + 54} C${cx + 10},${y + 66} ${cx + 8},${y + 82} ${cx},${y + 88} C${cx - 8},${y + 82} ${cx - 10},${y + 66} ${cx},${y + 54}Z`, fill: "#FF8A00", cut: false }),
    el("path", { d: `M${cx - 30},${y + 106} L${cx + 30},${y + 106} L${cx + 20},${y + 120} L${cx - 20},${y + 120}Z`, fill: "#C9A24A", stroke: "#12131C", "stroke-width": 5, "stroke-linejoin": "round" }),
  ];
};

const moon = (cx, cy, r) => [
  el("circle", { cx, cy, r, fill: "#F6E7B8", stroke: "#12131C", "stroke-width": 6 }),
  el("circle", { cx: cx - r * 0.3, cy: cy - r * 0.2, r: r * 0.16, fill: "#E5CF8E", cut: false }),
  el("circle", { cx: cx + r * 0.25, cy: cy + r * 0.3, r: r * 0.11, fill: "#E5CF8E", cut: false }),
  el("circle", { cx: cx + r * 0.35, cy: cy - r * 0.35, r: r * 0.07, fill: "#E5CF8E", cut: false }),
];

export const eclipsePoses = [
  {
    id: "watch",
    label: "On watch",
    capeFlow: 0.12,
    scarf: 0.6,
    arms: {
      L: { elbow: [284, 442], hand: [352, 422], kind: "fist", front: true },
      R: { elbow: [356, 446], hand: [290, 430], kind: "fist", front: true },
    },
    legs: { L: { knee: [284, 520], foot: [272, 562] }, R: { knee: [356, 520], foot: [368, 562] } },
    expr: { lens: "narrow", mouth: "flat", blush: 0 },
    fxBack: () => moon(488, 150, 62),
    fx: () => [fx.sparkle(150, 210, 14, "#E8C15A", "#12131C"), fx.sparkle(178, 168, 9, "#FFFFFF", "#12131C")],
  },
  {
    id: "lantern",
    label: "Lantern",
    capeFlow: -0.25,
    scarf: 0.8,
    arms: {
      R: { elbow: [414, 402], hand: [446, 420], kind: "fist", front: true, over: lantern(446, 426) },
    },
    expr: { lens: "open", mouth: "smirk", blush: 0 },
  },
  {
    id: "leap",
    label: "Leap",
    tilt: 12,
    capeFlow: -1,
    capeLift: 0.65,
    scarf: 1.2,
    arms: {
      L: { elbow: [234, 354], hand: [204, 318], kind: "fist", front: true },
      R: { elbow: [414, 420], hand: [450, 452], kind: "open" },
    },
    legs: { L: { knee: [262, 508], foot: [226, 522], shoeRot: -32 }, R: { knee: [356, 508], foot: [360, 554] } },
    expr: { lens: "narrow", mouth: "teeth", blush: 0 },
    fx: () => fx.lines([[520, 300, 580, 288], [530, 350, 600, 344], [514, 400, 570, 400]], "#12131C"),
  },
];

// ---------------------------------------------------------------------------
// Orbit — cosmic hero: bubble helmet, starfield cape, ringed-planet emblem.
// ---------------------------------------------------------------------------
const starfield = (D) =>
  D.pattern(
    90,
    90,
    `<rect width="90" height="90" fill="#26207A"/><circle cx="12" cy="18" r="2.6" fill="#fff"/><circle cx="58" cy="10" r="1.6" fill="#BFE9FF"/><circle cx="40" cy="48" r="3.2" fill="#fff"/><circle cx="76" cy="62" r="2" fill="#FFE38A"/><circle cx="20" cy="74" r="1.6" fill="#fff"/>`,
  );

export const orbit = {
  id: "orbit",
  name: "Orbit",
  blurb: "Bends starlight into shields and blasts.",
  skin: "#F7D3B8",
  skinShade: "#EDBB9C",
  outline: O,
  ol: 7,
  suit: "#4F46E5",
  suitShade: "#3B32B8",
  glove: { color: "#E7ECF7", from: 0.58 },
  boot: { color: "#E7ECF7", from: 0.5 },
  shoe: "#BAC4DC",
  iris: ["#0B3D63", "#22B8F0", "#A8ECFF"],
  cape: { color: "#1E1B5E", pattern: starfield },
  torsoDetail: () => [
    el("path", { d: "M254,356 L284,356 L300,478 L254,478Z", fill: "#818CF8" }),
    el("path", { d: "M386,356 L356,356 L340,478 L386,478Z", fill: "#818CF8" }),
    el("rect", { x: 248, y: 446, width: 144, height: 14, fill: "#E7ECF7" }),
  ],
  torsoFront: () => [
    el("circle", { cx: 320, cy: 410, r: 17, fill: "#FFD23F", stroke: O, "stroke-width": 4.5 }),
    el("ellipse", { cx: 320, cy: 410, rx: 32, ry: 9, fill: "none", stroke: O, "stroke-width": 9, transform: "rotate(-18 320 410)" }),
    el("ellipse", { cx: 320, cy: 410, rx: 32, ry: 9, fill: "none", stroke: "#FFF1B8", "stroke-width": 4, transform: "rotate(-18 320 410)", cut: false }),
  ],
  hairBack: () => el("path", { d: "M176,252 C170,152 240,104 320,104 C400,104 470,152 464,252 C468,296 480,328 472,350 C454,334 442,326 430,334 L210,334 C198,326 186,334 168,350 C160,328 172,296 176,252Z", fill: "#FF7EB6", stroke: O, "stroke-width": 7, "stroke-linejoin": "round" }),
  hairFront: () => [
    el("path", { d: "M188,240 C186,152 248,116 320,116 C392,116 454,152 452,240 C432,204 412,194 394,198 L378,160 L352,198 C332,194 310,194 290,200 L270,160 L252,202 C230,198 208,208 188,240Z", fill: "#FF7EB6", stroke: O, "stroke-width": 6, "stroke-linejoin": "round" }),
    stroke("M236,146 Q290,122 352,128", "#FFFFFF", 8, { cut: false, opacity: 0.55 }),
  ],
  neck: () => el("ellipse", { cx: 320, cy: 372, rx: 84, ry: 20, fill: "#DDE3F0", stroke: O, "stroke-width": 6 }),
  headFront: () => [
    el("circle", { cx: 320, cy: 240, r: 178, fill: "#BDEBFF", opacity: 0.2, stroke: O, "stroke-width": 6 }),
    stroke("M196,150 Q232,94 300,76", "#FFFFFF", 11, { cut: false, opacity: 0.85 }),
    stroke("M176,200 Q180,184 186,172", "#FFFFFF", 9, { cut: false, opacity: 0.85 }),
    stroke("M458,318 Q440,360 398,390", "#FFFFFF", 7, { cut: false, opacity: 0.5 }),
  ],
};

export const orbitPoses = [
  {
    id: "fly",
    label: "Up, up!",
    tilt: -16,
    capeFlow: -0.8,
    capeLift: 0.4,
    arms: {
      R: { elbow: [398, 322], hand: [410, 262], kind: "fist", front: true },
      L: { elbow: [230, 418], hand: [206, 448], kind: "open" },
    },
    legs: { L: { knee: [284, 524], foot: [272, 570], shoeRot: -8 }, R: { knee: [342, 522], foot: [336, 568], shoeRot: 8 } },
    expr: { eyes: "star", mouth: "grin", blush: 1 },
    fx: () => [fx.star(170, 600, 18, "#FFD23F"), fx.sparkle(222, 652, 14, "#A8ECFF"), fx.star(120, 660, 11, "#FFFFFF"), fx.sparkle(96, 560, 10, "#FFD23F")],
  },
  {
    id: "blast",
    label: "Star blast",
    capeFlow: 0.2,
    arms: {
      L: {
        elbow: [262, 446],
        hand: [292, 478],
        kind: "open",
        front: true,
        holds: (D) => [
          el("circle", { cx: 320, cy: 486, r: 96, fill: D.radial([[0, "#A8ECFF", 0.8], [1, "#22B8F0", 0]]), cut: false }),
          el("circle", { cx: 320, cy: 486, r: 46, fill: D.radial([[0, "#FFFFFF"], [0.45, "#A8ECFF"], [1, "#3B82F6"]]), stroke: O, "stroke-width": 5 }),
          el("ellipse", { cx: 320, cy: 486, rx: 66, ry: 16, fill: "none", stroke: "#FFFFFF", "stroke-width": 4, transform: "rotate(-24 320 486)", cut: false }),
        ],
      },
      R: { elbow: [378, 446], hand: [348, 478], kind: "open", front: true },
    },
    expr: { eyes: "determined", brows: "angry", mouth: "shout", blush: 0 },
    fx: () => [fx.sparkle(212, 520, 16, "#A8ECFF"), fx.sparkle(430, 540, 20, "#FFFFFF"), fx.star(450, 470, 12, "#FFD23F")],
  },
];

// ---------------------------------------------------------------------------
// Rocket Rae — jetpack pilot, aviator helmet with goggles, afro puffs.
// ---------------------------------------------------------------------------
export const rocketRae = {
  id: "rocket-rae",
  name: "Rocket Rae",
  blurb: "Fastest jetpack in the sky, loudest laugh too.",
  skin: "#8B5A3C",
  skinShade: "#744731",
  outline: O,
  ol: 7,
  noEars: true,
  suit: "#FF7A2F",
  suitShade: "#E0581A",
  glove: { color: "#F7F7FB", from: 0.6 },
  boot: { color: "#F7F7FB", from: 0.52 },
  shoe: "#FF7A2F",
  iris: ["#3A1F0F", "#8B5A2B", "#E0AE74"],
  hairBack: () =>
    [
      [176, 316],
      [464, 316],
    ].map(([cx, cy]) =>
      el("path", {
        d: Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          const r = i % 2 ? 44 : 50;
          return `${i ? "L" : "M"}${pt(polar([cx, cy], r, a))}`;
        }).join(" ") + "Z",
        fill: "#2E1B12",
        stroke: O,
        "stroke-width": 7,
        "stroke-linejoin": "round",
      }),
    ),
  backItem: (D, pose) => {
    const metal = D.linear([[0, "#F2F4F8"], [0.5, "#C9D0DC"], [1, "#8E98AA"]], { x1: 0, y1: 0, x2: 1, y2: 0 });
    const tank = (x) => [
      el("rect", { x, y: 352, width: 46, height: 118, rx: 22, fill: metal, stroke: O, "stroke-width": 6 }),
      el("path", { d: `M${x + 4},${372} Q${x + 23},${330} ${x + 42},${372}Z`, fill: "#E63946", stroke: O, "stroke-width": 6, "stroke-linejoin": "round" }),
      el("rect", { x: x + 9, y: 466, width: 28, height: 18, rx: 4, fill: "#5B6476", stroke: O, "stroke-width": 5 }),
    ];
    const flames = pose.flames
      ? [222, 372].map((x) =>
          g(
            { transform: `translate(${x + 23} 548) rotate(180)` },
            el("path", { d: "M0,62 C-30,54 -30,14 -18,-14 C-12,-4 -6,0 -2,-4 C-8,-26 2,-46 14,-60 C12,-36 30,-24 28,8 C28,40 18,62 0,62Z", fill: D.linear([[0, "#FFE066"], [0.55, "#FF8A00"], [1, "#FF3D2E"]], { x1: 0, y1: 1, x2: 0, y2: 0 }), stroke: O, "stroke-width": 5, "stroke-linejoin": "round" }),
            el("path", { d: "M0,48 C-14,46 -16,22 -8,6 C-2,14 6,10 6,-6 C14,6 16,20 14,32 C12,42 8,48 0,48Z", fill: "#FFF3B0", cut: false }),
          ),
        )
      : null;
    return [flames, tank(222), tank(372)];
  },
  torsoDetail: () => [
    el("path", { d: "M284,356 L356,356 L320,392Z", fill: "#FFFFFF" }),
    stroke("M320,392 L320,476", "#C94C10", 4),
    el("rect", { x: 248, y: 448, width: 144, height: 12, fill: "#C94C10" }),
  ],
  torsoFront: () => [
    el("circle", { cx: 350, cy: 416, r: 15, fill: "#FFFFFF", stroke: O, "stroke-width": 4 }),
    el("path", { d: "M350,404 C356,410 357,420 354,426 L346,426 C343,420 344,410 350,404Z", fill: "#E63946", cut: false }),
  ],
  headFront: (D) => {
    const lens = D.radial([[0, "#E6FBFF"], [0.6, "#5CD3F5"], [1, "#1E88B8"]], { cx: 0.35, cy: 0.35, r: 0.7 });
    return [
      el("path", { d: "M184,268 C180,150 244,110 320,110 C396,110 460,150 456,268 C432,236 400,216 320,214 C240,216 208,236 184,268Z", fill: "#F4F5FA", stroke: O, "stroke-width": 7, "stroke-linejoin": "round" }),
      el("path", { d: "M302,112 L338,112 L336,214 L304,214Z", fill: "#FF7A2F", cut: false }),
      el("path", { d: "M184,268 C180,150 244,110 320,110 C396,110 460,150 456,268 C432,236 400,216 320,214 C240,216 208,236 184,268Z", fill: "none", stroke: O, "stroke-width": 7, cut: false }),
      ...[186, 454].flatMap((cx) => [el("circle", { cx, cy: 282, r: 27, fill: "#F4F5FA", stroke: O, "stroke-width": 6 }), el("circle", { cx, cy: 282, r: 12, fill: "#FF7A2F", stroke: O, "stroke-width": 4 })]),
      stroke("M196,210 Q320,170 444,210", "#3B3B4F", 12),
      ...[282, 358].flatMap((cx) => [
        el("circle", { cx, cy: 196, r: 30, fill: "#FF7A2F", stroke: O, "stroke-width": 6 }),
        el("circle", { cx, cy: 196, r: 20, fill: lens, stroke: O, "stroke-width": 4 }),
        el("ellipse", { cx: cx - 7, cy: 189, rx: 6, ry: 4, fill: "#FFFFFF", cut: false }),
      ]),
      el("rect", { x: 308, y: 188, width: 24, height: 12, rx: 5, fill: "#FF7A2F", stroke: O, "stroke-width": 4 }),
    ];
  },
};

export const rocketRaePoses = [
  {
    id: "blastoff",
    label: "Blast off",
    flames: true,
    arms: {
      R: { elbow: [402, 330], hand: [414, 272], kind: "fist", front: true },
      L: { elbow: [230, 392], hand: [202, 356], kind: "peace" },
    },
    legs: { L: { knee: [302, 524], foot: [302, 568], shoeRot: 8 }, R: { knee: [340, 524], foot: [342, 568], shoeRot: -8 } },
    expr: { eyes: "open", mouth: "grin", blush: 1 },
    fx: () => [fx.sparkle(480, 220, 18), fx.sparkle(150, 290, 12, "#FFFFFF"), fx.lines([[230, 650, 226, 690], [300, 640, 300, 684], [410, 650, 414, 690]])],
  },
  {
    id: "thumbs",
    label: "Thumbs up",
    arms: {
      R: { elbow: [414, 430], hand: [392, 404], kind: "thumb", front: true },
      L: { elbow: [226, 440], hand: [258, 464], kind: "fist", front: true },
    },
    expr: { eyesL: "happy", eyesR: "open", mouth: "grin", blush: 1 },
    fx: () => [fx.sparkle(452, 330, 16), fx.sparkle(476, 296, 10, "#FFFFFF")],
  },
];
