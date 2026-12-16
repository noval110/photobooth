/**
 * Anime collection: original chibi characters with expressive faces.
 * Shared look: softer plum line, cel shading, big sparkly eyes.
 */
import { fx, heartD } from "./chibi.mjs";
import { el, polar, pt } from "./svg.mjs";

const O = "#3B2A3F";
const stroke = (d, color, w, extra = {}) => el("path", { d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra });
const shape = (d, fill, w = 5.5, extra = {}) => el("path", { d, fill, stroke: O, "stroke-width": w, "stroke-linejoin": "round", ...extra });
const shine = (d, w = 8) => stroke(d, "#FFFFFF", w, { cut: false, opacity: 0.55 });

const base = { outline: O, ol: 5.5, lash: "#2A1E2E", armW: 28, legW: 32 };

// ---------------------------------------------------------------------------
// Hana — pink bob, star clip, oversized mint hoodie.
// ---------------------------------------------------------------------------
export const hana = {
  ...base,
  id: "hana",
  name: "Hana",
  blurb: "Bubbly, loud, and always first to the photobooth.",
  skin: "#FFE4D6",
  skinShade: "#F8CDB9",
  suit: "#8EE6C9",
  suitShade: "#66CFAE",
  cuff: { color: "#7ADCBB", from: 0.78 },
  legColor: "#43385E",
  shoe: "#FF8FB8",
  iris: ["#3F2A8C", "#8B6CF0", "#D8CCFF"],
  brow: "#D9638F",
  hairBack: () => shape("M170,262 C158,150 230,98 320,98 C410,98 482,150 470,262 L474,352 C474,374 450,380 438,366 L202,366 C190,380 166,374 166,352Z", "#FF9CC2"),
  hairFront: () => [
    shape("M186,264 C176,160 240,112 320,112 C400,112 464,160 454,264 C446,226 432,206 414,194 L404,234 L384,188 C366,182 344,180 326,182 L312,228 L296,184 C272,186 248,192 230,202 C210,216 194,238 186,264Z", "#FF9CC2"),
    shape("M188,238 C176,288 178,332 198,368 C206,334 210,298 212,258Z", "#FF9CC2"),
    shape("M452,238 C464,288 462,332 442,368 C434,334 430,298 428,258Z", "#FF9CC2"),
    shine("M242,140 Q300,120 362,126"),
  ],
  headFront: () => [el("polygon", { points: starPoly(408, 152, 20, 9), fill: "#FFD23F", stroke: O, "stroke-width": 5, "stroke-linejoin": "round" })],
  neck: () => [
    shape("M252,358 Q320,398 388,358 L394,382 Q320,424 246,382Z", "#7ADCBB"),
    stroke("M300,388 L296,430", "#FFFFFF", 5),
    stroke("M340,388 L344,430", "#FFFFFF", 5),
    el("circle", { cx: 296, cy: 432, r: 5, fill: "#FF8FB8", stroke: O, "stroke-width": 3 }),
    el("circle", { cx: 344, cy: 432, r: 5, fill: "#FF8FB8", stroke: O, "stroke-width": 3 }),
  ],
  torsoDetail: () => [stroke("M276,440 L364,440 L372,474 L268,474Z", "#5CC6A4", 4)],
};

function starPoly(cx, cy, r1, r2) {
  return Array.from({ length: 10 }, (_, i) => pt(polar([cx, cy], i % 2 ? r2 : r1, -Math.PI / 2 + (i * Math.PI) / 5))).join(" ");
}

export const hanaPoses = [
  {
    id: "peace",
    label: "Peace",
    headTilt: -6,
    arms: { R: { elbow: [404, 382], hand: [414, 318], kind: "peace", front: true } },
    legs: { R: { knee: [354, 514], foot: [374, 548], shoeRot: 18 } },
    expr: { eyesL: "happy", eyesR: "open", mouth: "grin", blush: 2 },
    fx: () => [fx.sparkle(478, 214, 18), fx.sparkle(166, 150, 14, "#FF9CC2", O), fx.heart(176, 210, 13, "#FF4F8B", O, -14)],
  },
  {
    id: "yay",
    label: "Yay!",
    arms: {
      L: { elbow: [228, 336], hand: [196, 288], kind: "open", front: true },
      R: { elbow: [412, 336], hand: [444, 288], kind: "open", front: true },
    },
    legs: { L: { knee: [270, 508], foot: [244, 532], shoeRot: -26 } },
    expr: { eyes: "happy", mouth: "shout", blush: 2 },
    fx: () => [fx.sparkle(150, 230, 16), fx.sparkle(496, 228, 18, "#8EE6C9", O), fx.star(486, 160, 12, "#FF9CC2", O), fx.star(148, 170, 10, "#FFD23F", O)],
  },
  {
    id: "shy",
    label: "So shy",
    arms: {
      L: { elbow: [236, 414], hand: [232, 320], kind: "mitt", front: true },
      R: { elbow: [404, 414], hand: [408, 320], kind: "mitt", front: true },
    },
    legs: { L: { knee: [300, 520], foot: [304, 562], shoeRot: 16 }, R: { knee: [340, 520], foot: [336, 562], shoeRot: -16 } },
    expr: { eyes: "open", mouth: "wobble", blush: 2, brows: "worried" },
    fx: () => [fx.heart(474, 150, 16, "#FF4F8B", O, 14), fx.heart(500, 208, 10, "#FF9CC2", O, -10), fx.heart(160, 170, 11, "#FF9CC2", O, -12)],
  },
];

// ---------------------------------------------------------------------------
// Ren — spiky navy hair, red headband, open black jacket.
// ---------------------------------------------------------------------------
function spikes(cx, cy, rOut, rIn, a0, a1, n) {
  const pts = [];
  for (let i = 0; i <= n * 2; i++) {
    const a = a0 + ((a1 - a0) * i) / (n * 2);
    pts.push(polar([cx, cy], i % 2 ? rIn : rOut, a));
  }
  return pts;
}

export const ren = {
  ...base,
  id: "ren",
  name: "Ren",
  blurb: "Never gives up. Never stops grinning.",
  skin: "#F7D0B0",
  skinShade: "#EDB892",
  suit: "#FFFFFF",
  suitShade: "#E3E3EE",
  sleeve: "#2B2D42",
  cuff: { color: "#E63946", from: 0.8 },
  legColor: "#3E5BA9",
  shoe: "#E63946",
  iris: ["#7A1E12", "#E0503A", "#FFC0A8"],
  brow: "#283A6E",
  hairBack: () => {
    const pts = spikes(320, 246, 182, 138, Math.PI * 0.98, Math.PI * 2.02, 8);
    return shape(`M${pts.map(pt).join(" L")} L460,330 L180,330Z`, "#283A6E");
  },
  hairFront: () => {
    const zig = [[188, 252], [204, 196], [222, 238], [244, 172], [266, 226], [290, 162], [310, 224], [334, 160], [352, 222], [378, 166], [394, 228], [416, 182], [432, 238], [452, 252]];
    return [
      shape(`M${zig.map(pt).join(" L")} C452,150 392,104 320,104 C248,104 188,150 188,252Z`, "#283A6E"),
      shine("M248,132 Q300,114 350,120", 9),
    ];
  },
  headFront: () => [
    stroke("M188,214 C214,152 270,130 320,130 C370,130 426,152 452,214", O, 34),
    stroke("M188,214 C214,152 270,130 320,130 C370,130 426,152 452,214", "#E63946", 23),
    shape("M448,196 C482,200 512,214 532,236 C506,232 484,228 462,222Z", "#E63946", 5),
    shape("M450,212 C478,226 498,250 506,276 C484,262 466,250 452,236Z", "#E63946", 5),
  ],
  torsoDetail: () => [
    el("path", { d: "M250,356 L298,356 L300,478 L250,478Z", fill: "#2B2D42" }),
    el("path", { d: "M390,356 L342,356 L340,478 L390,478Z", fill: "#2B2D42" }),
    el("rect", { x: 300, y: 408, width: 40, height: 8, fill: "#E63946" }),
    el("rect", { x: 300, y: 422, width: 40, height: 8, fill: "#E63946" }),
    stroke("M298,360 L300,476", "#5A5D78", 3),
    stroke("M342,360 L340,476", "#5A5D78", 3),
  ],
};

export const renPoses = [
  {
    id: "fired-up",
    label: "Fired up",
    arms: {
      R: { elbow: [410, 348], hand: [446, 300], kind: "fist", front: true },
      L: { elbow: [232, 434], hand: [262, 448], kind: "fist", front: true },
    },
    legs: { L: { knee: [280, 518], foot: [266, 562] }, R: { knee: [360, 518], foot: [374, 562] } },
    expr: { eyes: "determined", mouth: "teeth", brows: "angry", blush: 0 },
    fx: (D) => [fx.flame(492, 248, 1.15, D, O), fx.sparkle(160, 200, 14, "#FFD23F", O)],
  },
  {
    id: "laugh",
    label: "Ha ha!",
    headTilt: 8,
    arms: {
      R: { elbow: [446, 318], hand: [440, 214], kind: "mitt", front: true },
      L: { elbow: [234, 432], hand: [244, 470], kind: "mitt" },
    },
    expr: { eyes: "happy", mouth: "grin", blush: 1 },
    fx: () => [fx.sweat(498, 170, 0.85, O), fx.lines([[160, 210, 132, 196], [156, 252, 126, 252]], O, 6)],
  },
  {
    id: "shocked",
    label: "No way!",
    arms: {
      L: { elbow: [232, 386], hand: [200, 340], kind: "open", front: true },
      R: { elbow: [408, 386], hand: [440, 340], kind: "open", front: true },
    },
    expr: { eyes: "surprised", mouth: "shout", blush: 0 },
    fx: () => [...fx.shock(320, 236, 200, 232, 7, -2.7, -0.44, O), fx.sweat(170, 196, 0.75, O), fx.sweat(478, 214, 0.65, O)],
  },
];

// ---------------------------------------------------------------------------
// Yuki — lavender side ponytail, navy blazer, red bow.
// ---------------------------------------------------------------------------
export const yuki = {
  ...base,
  id: "yuki",
  name: "Yuki",
  blurb: "Writes love letters, cries at movies, owns it.",
  skin: "#FFE7DA",
  skinShade: "#F8D0BE",
  suit: "#2F3A6E",
  suitShade: "#232C57",
  cuff: { color: "#FFFFFF", from: 0.82 },
  legColor: "#FFE7DA",
  sock: { color: "#FFFFFF", from: 0.36 },
  shoe: "#6B3E26",
  iris: ["#1F4E7A", "#4FA3E0", "#C2E7FF"],
  brow: "#8C74D8",
  hairBack: () => [
    shape("M168,252 C160,140 232,96 320,96 C408,96 480,140 472,252 L482,470 C452,500 402,494 382,472 L258,472 C238,494 188,500 158,470Z", "#B9A5F5"),
    shape("M452,166 C524,178 548,262 528,342 C512,402 526,444 546,474 C486,466 472,404 476,342 C480,282 470,222 440,196Z", "#B9A5F5"),
  ],
  hairFront: () => [
    shape("M186,264 C176,160 240,110 320,110 C400,110 464,160 454,264 C440,224 420,202 396,192 C380,226 350,246 300,252 C320,228 328,208 326,182 C296,192 260,200 236,216 C214,230 196,248 186,264Z", "#B9A5F5"),
    shape("M190,238 C174,302 176,362 196,406 C206,362 212,302 214,258Z", "#B9A5F5"),
    shape("M450,238 C466,302 464,362 444,406 C434,362 428,302 426,258Z", "#B9A5F5"),
    shine("M240,138 Q296,118 356,124"),
  ],
  headFront: () => [
    shape("M452,172 L486,146 L490,196Z", "#E63946", 5),
    shape("M452,172 L426,136 L420,186Z", "#E63946", 5),
    el("circle", { cx: 452, cy: 172, r: 10, fill: "#E63946", stroke: O, "stroke-width": 5 }),
  ],
  lower: () => [
    shape("M254,450 L386,450 L414,514 Q320,532 226,514Z", "#3B4A8C"),
    stroke("M290,456 L276,520", "#2A3570", 3, { cut: false }),
    stroke("M320,456 L320,524", "#2A3570", 3, { cut: false }),
    stroke("M350,456 L364,520", "#2A3570", 3, { cut: false }),
    stroke("M244,492 Q320,508 396,492", "#E63946", 3, { cut: false, opacity: 0.7 }),
  ],
  torsoDetail: () => [
    el("path", { d: "M292,356 L348,356 L320,410Z", fill: "#FFFFFF" }),
    stroke("M292,356 L320,410 L348,356", "#1C244A", 4),
    el("circle", { cx: 320, cy: 440, r: 5, fill: "#FFD23F" }),
  ],
  torsoFront: () => [
    shape("M320,378 L292,362 L294,394Z", "#E63946", 4.5),
    shape("M320,378 L348,362 L346,394Z", "#E63946", 4.5),
    el("circle", { cx: 320, cy: 378, r: 7, fill: "#E63946", stroke: O, "stroke-width": 4 }),
  ],
};

export const yukiPoses = [
  {
    id: "letter",
    label: "Love letter",
    headTilt: 6,
    arms: {
      L: {
        elbow: [256, 436],
        hand: [290, 440],
        kind: "mitt",
        front: true,
        holds: () => [
          el("rect", { x: 266, y: 408, width: 108, height: 70, rx: 7, fill: "#FFF6E8", stroke: O, "stroke-width": 5 }),
          stroke("M268,412 L320,450 L372,412", O, 4),
          el("path", { d: heartD(320, 446, 13), fill: "#FF4F8B", stroke: O, "stroke-width": 3.5 }),
        ],
      },
      R: { elbow: [384, 436], hand: [350, 440], kind: "mitt", front: true },
    },
    expr: { eyes: "happy", mouth: "smile", blush: 2 },
    fx: () => [fx.heart(176, 170, 16, "#FF4F8B", O, -16), fx.heart(150, 232, 10, "#FF9CC2", O, 10), fx.heart(500, 236, 12, "#FF9CC2", O, 12)],
  },
  {
    id: "cry",
    label: "Waaah",
    arms: {
      L: { elbow: [236, 428], hand: [242, 464], kind: "fist" },
      R: { elbow: [404, 428], hand: [398, 464], kind: "fist" },
    },
    expr: { eyes: "teary", mouth: "wobble", blush: 1, brows: "worried" },
    fx: () => [fx.sweat(150, 330, 0.8, O), fx.sweat(498, 330, 0.8, O), fx.sweat(170, 400, 0.5, O), fx.sweat(478, 404, 0.55, O)],
  },
  {
    id: "wave",
    label: "Hello!",
    arms: { R: { elbow: [424, 360], hand: [462, 304], kind: "open", front: true } },
    legs: { R: { knee: [354, 516], foot: [368, 556], shoeRot: 18 } },
    expr: { eyes: "open", mouth: "grin", blush: 1 },
    fx: () => [fx.note(150, 210, 1, "#7C5CFF", O), fx.note(520, 220, 0.8, "#FF4F8B", O), fx.sparkle(178, 286, 12)],
  },
];
