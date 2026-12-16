/**
 * Cute collection: original 3D-style mascots. Soft gradients, specular
 * highlights, tinted outlines instead of hard black lines.
 */
import { heartD, sparkleD } from "./chibi.mjs";
import { blobPath, el, g } from "./svg.mjs";

const stroke = (d, color, w, extra = {}) => el("path", { d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra });
const INK = "#3A2630";

/** Glossy kawaii face. kind: happy | closed | wink | cry | open */
function face(cx, cy, kind = "happy", { spread = 44, mouth = "smile", scale = 1 } = {}) {
  const s = scale;
  const out = [];
  const eyeOpen = (x) => [
    el("ellipse", { cx: x, cy, rx: 13 * s, ry: 17 * s, fill: INK }),
    el("ellipse", { cx: x - 4 * s, cy: cy - 6 * s, rx: 5.5 * s, ry: 6.5 * s, fill: "#FFFFFF", cut: false }),
    el("circle", { cx: x + 5 * s, cy: cy + 7 * s, r: 2.6 * s, fill: "#FFFFFF", cut: false }),
  ];
  const arc = (x, up = true) => stroke(`M${x - 13 * s},${cy + (up ? 4 : -2) * s} Q${x},${cy + (up ? -12 : 10) * s} ${x + 13 * s},${cy + (up ? 4 : -2) * s}`, INK, 6 * s);
  const L = cx - spread * s;
  const R = cx + spread * s;
  if (kind === "happy" || kind === "open") out.push(...eyeOpen(L), ...eyeOpen(R));
  if (kind === "closed") out.push(arc(L, false), arc(R, false));
  if (kind === "smiley") out.push(arc(L), arc(R));
  if (kind === "wink") out.push(...eyeOpen(L), arc(R));
  if (kind === "cry") {
    out.push(arc(L, false), arc(R, false));
    for (const x of [L, R]) out.push(stroke(`M${x},${cy + 8 * s} Q${x + 4 * s},${cy + 30 * s} ${x - 2 * s},${cy + 54 * s}`, "#7CC8FF", 9 * s, { cut: false, opacity: 0.9 }));
  }
  const my = cy + 22 * s;
  if (mouth === "smile") out.push(stroke(`M${cx - 10 * s},${my} Q${cx - 5 * s},${my + 8 * s} ${cx},${my} Q${cx + 5 * s},${my + 8 * s} ${cx + 10 * s},${my}`, INK, 5 * s));
  if (mouth === "open") out.push(el("path", { d: `M${cx - 14 * s},${my - 2 * s} Q${cx},${my} ${cx + 14 * s},${my - 2 * s} Q${cx + 10 * s},${my + 20 * s} ${cx},${my + 20 * s} Q${cx - 10 * s},${my + 20 * s} ${cx - 14 * s},${my - 2 * s}Z`, fill: "#8A2B45" }), el("ellipse", { cx, cy: my + 13 * s, rx: 7 * s, ry: 4 * s, fill: "#FF8FA3", cut: false }));
  if (mouth === "o") out.push(el("ellipse", { cx, cy: my + 4 * s, rx: 7 * s, ry: 8 * s, fill: "#8A2B45" }));
  if (mouth === "frown") out.push(stroke(`M${cx - 10 * s},${my + 6 * s} Q${cx},${my - 3 * s} ${cx + 10 * s},${my + 6 * s}`, INK, 5 * s));
  if (mouth === "blep") out.push(stroke(`M${cx - 11 * s},${my} Q${cx},${my + 8 * s} ${cx + 11 * s},${my}`, INK, 5 * s), el("path", { d: `M${cx - 2 * s},${my + 3 * s} Q${cx + 6 * s},${my + 22 * s} ${cx + 12 * s},${my + 2 * s}Z`, fill: "#FF8FA3", stroke: "#D9536F", "stroke-width": 3 * s }));
  if (mouth === "rawr")
    out.push(
      el("path", { d: `M${cx - 22 * s},${my - 4 * s} Q${cx},${my} ${cx + 22 * s},${my - 4 * s} Q${cx + 16 * s},${my + 28 * s} ${cx},${my + 28 * s} Q${cx - 16 * s},${my + 28 * s} ${cx - 22 * s},${my - 4 * s}Z`, fill: "#8A2B45" }),
      el("path", { d: `M${cx - 16 * s},${my - 3 * s} L${cx - 10 * s},${my + 8 * s} L${cx - 5 * s},${my - 2 * s}Z M${cx + 16 * s},${my - 3 * s} L${cx + 10 * s},${my + 8 * s} L${cx + 5 * s},${my - 2 * s}Z`, fill: "#FFFFFF", cut: false }),
      el("ellipse", { cx, cy: my + 19 * s, rx: 9 * s, ry: 5 * s, fill: "#FF8FA3", cut: false }),
    );
  out.push(
    el("ellipse", { cx: L - 18 * s, cy: cy + 22 * s, rx: 19 * s, ry: 11 * s, fill: "#FF8FB0", opacity: 0.6, cut: false }),
    el("ellipse", { cx: R + 18 * s, cy: cy + 22 * s, rx: 19 * s, ry: 11 * s, fill: "#FF8FB0", opacity: 0.6, cut: false }),
  );
  return out;
}

const sparkle = (x, y, r, color = "#FFD23F", line = "#E8A400") => el("path", { d: sparkleD(x, y, r), fill: color, stroke: line, "stroke-width": 3, "stroke-linejoin": "round" });
const heart3d = (D, x, y, s, rot = 0) =>
  g(
    { transform: rot ? `rotate(${rot} ${x} ${y})` : undefined },
    el("path", { d: heartD(x, y, s), fill: D.radial([[0, "#FFC2D6"], [0.5, "#FF5C93"], [1, "#D81B60"]], { cx: 0.35, cy: 0.3, r: 0.8 }), stroke: "#B0144E", "stroke-width": 3.5 }),
    el("ellipse", { cx: x - s * 0.42, cy: y - s * 0.3, rx: s * 0.22, ry: s * 0.14, fill: "#FFFFFF", opacity: 0.85, transform: `rotate(-30 ${x - s * 0.42} ${y - s * 0.3})`, cut: false }),
  );

// ---------------------------------------------------------------------------
// Bao — a steamed bun with feelings.
// ---------------------------------------------------------------------------
function bao(D, { arms, faceKind, mouth, extra = [] }) {
  const dough = D.radial([[0, "#FFFFFF"], [0.55, "#FFF3DF"], [1, "#EBCB9C"]], { cx: 0.4, cy: 0.32, r: 0.75 });
  const body = "M320,262 C420,262 506,336 506,436 C506,512 430,546 320,546 C210,546 134,512 134,436 C134,336 220,262 320,262Z";
  const nub = ([x, y, r]) => el("ellipse", { cx: x, cy: y, rx: 30, ry: 22, fill: dough, stroke: "#D9B27A", "stroke-width": 5, transform: `rotate(${r} ${x} ${y})` });
  return g(
    {},
    arms.map(nub),
    el("path", { d: body, fill: dough, stroke: "#D9B27A", "stroke-width": 5 }),
    ...[-56, -28, 0, 28, 56].map((dx) => stroke(`M${320 + dx * 0.25},${270} Q${320 + dx * 1.1},${300} ${320 + dx * 1.7},${330}`, "#E7C894", 5, { cut: false })),
    el("ellipse", { cx: 320, cy: 270, rx: 18, ry: 10, fill: "#F3DDB4", stroke: "#D9B27A", "stroke-width": 4 }),
    el("ellipse", { cx: 250, cy: 330, rx: 40, ry: 22, fill: "#FFFFFF", opacity: 0.9, transform: "rotate(-24 250 330)", cut: false }),
    el("path", { d: "M170,470 Q320,560 470,470 Q420,530 320,536 Q220,530 170,470Z", fill: "#D9A866", opacity: 0.35, cut: false }),
    ...face(320, 420, faceKind, { spread: 50, mouth }),
    extra,
  );
}

const steam = (x, y) => stroke(`M${x},${y} C${x - 18},${y - 20} ${x + 18},${y - 36} ${x},${y - 58} C${x - 14},${y - 74} ${x + 10},${y - 90} ${x},${y - 104}`, "#FFFFFF", 10);

export const baoChar = {
  collection: "cute",
  character: { id: "bao", name: "Bao", blurb: "Soft, warm, and a little bit squishy." },
  items: [
    {
      id: "happy",
      label: "Hooray",
      draw: (D) => bao(D, { arms: [[142, 360, -40], [498, 360, 40]], faceKind: "happy", mouth: "open", extra: [sparkle(140, 270, 22), sparkle(500, 262, 16, "#FFFFFF", "#E8C08A"), sparkle(470, 210, 10)] }),
    },
    {
      id: "sleepy",
      label: "Nap time",
      draw: (D) => bao(D, { arms: [[150, 470, 20], [490, 470, -20]], faceKind: "closed", mouth: "o", extra: [steam(280, 238), steam(360, 230), zz(470, 270)] }),
    },
  ],
};

function zz(x, y) {
  return [0, 1].map((i) => {
    const k = 1 - i * 0.35;
    const dx = x + i * 34;
    const dy = y - i * 36;
    const d = `M${dx - 15 * k},${dy - 15 * k} L${dx + 15 * k},${dy - 15 * k} L${dx - 15 * k},${dy + 15 * k} L${dx + 15 * k},${dy + 15 * k}`;
    return g({}, stroke(d, "#5B4BC4", 14 * k), stroke(d, "#A99BFF", 7 * k, { cut: false }));
  });
}

// ---------------------------------------------------------------------------
// Kumo — a cloud with a rainbow (or a rain shower, on bad days).
// ---------------------------------------------------------------------------
const CLOUD = "M196,484 C146,484 122,436 152,398 C140,334 204,298 250,322 C268,256 368,244 398,302 C440,268 516,300 504,366 C556,378 556,476 486,484Z";

export const kumo = {
  collection: "cute",
  character: { id: "kumo", name: "Kumo", blurb: "Brings the rainbow. Sometimes the rain." },
  items: [
    {
      id: "rainbow",
      label: "Rainbow",
      draw: (D) => {
        const colors = ["#FF6B6B", "#FFA94D", "#FFD43B", "#69DB7C", "#4DABF7", "#9775FA"];
        const arcs = colors.map((c, i) => {
          const r = 214 - i * 17;
          return stroke(`M${330 - r},446 A${r},${r} 0 0 1 ${330 + r},446`, c, 18);
        });
        return g(
          {},
          arcs,
          el("path", { d: CLOUD, fill: D.linear([[0, "#FFFFFF"], [1, "#D7E8FF"]]), stroke: "#A9C7F5", "stroke-width": 6, "stroke-linejoin": "round" }),
          el("ellipse", { cx: 268, cy: 334, rx: 34, ry: 18, fill: "#FFFFFF", transform: "rotate(-20 268 334)", cut: false }),
          ...face(330, 410, "happy", { spread: 46, mouth: "open" }),
          sparkle(520, 280, 20),
          sparkle(150, 300, 13, "#FFFFFF", "#A9C7F5"),
        );
      },
    },
    {
      id: "rainy",
      label: "Rainy day",
      draw: (D) => {
        const drop = (x, y, s = 1) => el("path", { d: `M${x},${y - 22 * s} C${x + 8 * s},${y - 10 * s} ${x + 15 * s},${y} ${x + 15 * s},${y + 9 * s} C${x + 15 * s},${y + 19 * s} ${x + 8 * s},${y + 24 * s} ${x},${y + 24 * s} C${x - 8 * s},${y + 24 * s} ${x - 15 * s},${y + 19 * s} ${x - 15 * s},${y + 9 * s} C${x - 15 * s},${y} ${x - 8 * s},${y - 10 * s} ${x},${y - 22 * s}Z`, fill: D.linear([[0, "#C5E6FF"], [1, "#4DABF7"]]), stroke: "#2F8AD6", "stroke-width": 3.5 });
        return g(
          {},
          drop(220, 560), drop(300, 600, 0.8), drop(380, 566), drop(460, 604, 0.7), drop(260, 650, 0.6), drop(420, 654, 0.6),
          el("path", { d: CLOUD, fill: D.linear([[0, "#F2F5FB"], [1, "#B8C6DD"]]), stroke: "#93A6C4", "stroke-width": 6, "stroke-linejoin": "round" }),
          el("ellipse", { cx: 268, cy: 334, rx: 34, ry: 18, fill: "#FFFFFF", opacity: 0.8, transform: "rotate(-20 268 334)", cut: false }),
          ...face(330, 410, "cry", { spread: 46, mouth: "frown" }),
        );
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// Boba — bubble tea with a big straw and a bigger personality.
// ---------------------------------------------------------------------------
function boba(D, { faceKind, mouth, arm, extra = [] }) {
  const tea = D.linear([[0, "#F6DDBE"], [1, "#D7A06A"]]);
  const cup = "M228,316 L412,316 L394,560 Q392,584 368,584 L272,584 Q248,584 246,560Z";
  const pearls = [[276, 556], [306, 566], [338, 562], [366, 552], [290, 532], [322, 540], [352, 530], [270, 512]];
  return g(
    {},
    arm ? el("ellipse", { cx: arm[0], cy: arm[1], rx: 22, ry: 16, fill: tea, stroke: "#B9814B", "stroke-width": 4.5, transform: `rotate(${arm[2]} ${arm[0]} ${arm[1]})` }) : null,
    stroke("M352,316 L398,150", "#B03A6B", 30),
    stroke("M352,316 L398,150", "#FF7EB6", 22),
    ...[190, 230, 270].map((y) => stroke(`M${352 + ((316 - y) / 166) * 46 - 10},${y + 4} L${352 + ((316 - y) / 166) * 46 + 10},${y - 4}`, "#FFFFFF", 6, { cut: false })),
    el("path", { d: cup, fill: tea, stroke: "#B9814B", "stroke-width": 5, "stroke-linejoin": "round" }),
    ...pearls.map(([x, y]) => g({}, el("circle", { cx: x, cy: y, r: 13, fill: "#3B2418", cut: false }), el("circle", { cx: x - 4, cy: y - 4, r: 3.5, fill: "#FFFFFF", opacity: 0.7, cut: false }))),
    stroke("M252,340 L264,536", "#FFFFFF", 12, { cut: false, opacity: 0.45 }),
    el("path", { d: "M216,318 Q320,236 424,318Z", fill: "#FFFFFF", opacity: 0.7, stroke: "#E2CDB8", "stroke-width": 5, "stroke-linejoin": "round" }),
    el("ellipse", { cx: 320, cy: 318, rx: 108, ry: 15, fill: "#FFFFFF", stroke: "#D8BFA4", "stroke-width": 5 }),
    stroke("M262,290 Q290,268 320,262", "#FFFFFF", 7, { cut: false }),
    ...face(320, 420, faceKind, { spread: 40, mouth, scale: 1 }),
    extra,
  );
}

export const bobaChar = {
  collection: "cute",
  character: { id: "boba", name: "Boba", blurb: "Fully sweet, extra pearls." },
  items: [
    { id: "cheers", label: "Cheers", draw: (D) => boba(D, { faceKind: "smiley", mouth: "open", arm: [214, 380, -40], extra: [sparkle(176, 300, 18), sparkle(460, 420, 14, "#FFFFFF", "#D8BFA4")] }) },
    { id: "wink", label: "Wink", draw: (D) => boba(D, { faceKind: "wink", mouth: "blep", extra: [heart3d(D, 470, 400, 26, 14), heart3d(D, 176, 380, 16, -14)] }) },
  ],
};

// ---------------------------------------------------------------------------
// Dino — a round little dinosaur.
// ---------------------------------------------------------------------------
function dino(D, { faceKind, mouth, arms, extra = [] }) {
  const skin = D.radial([[0, "#C9F5A8"], [0.5, "#86D96A"], [1, "#4FA83A"]], { cx: 0.4, cy: 0.3, r: 0.8 });
  const body = blobPath([[320, 250], [420, 276], [460, 380], [470, 500], [400, 572], [320, 580], [240, 572], [172, 500], [182, 380], [222, 276]]);
  const spikes = [[350, 252, -10], [404, 276, 20], [446, 330, 48], [466, 398, 72]].map(([x, y, r]) =>
    el("path", { d: `M${x - 18},${y + 6} L${x},${y - 30} L${x + 18},${y + 6}Z`, fill: D.linear([[0, "#FFC37A"], [1, "#FF8A3D"]]), stroke: "#D9662A", "stroke-width": 4.5, "stroke-linejoin": "round", transform: `rotate(${r} ${x} ${y})` }),
  );
  return g(
    {},
    el("path", { d: "M440,520 C500,530 540,500 556,456 C540,508 520,560 450,566Z", fill: skin, stroke: "#3E8A2E", "stroke-width": 5, "stroke-linejoin": "round" }),
    spikes,
    el("path", { d: body, fill: skin, stroke: "#3E8A2E", "stroke-width": 5, "stroke-linejoin": "round" }),
    el("ellipse", { cx: 320, cy: 490, rx: 92, ry: 72, fill: D.radial([[0, "#FFFBEA"], [1, "#F5E2B0"]]), stroke: "#E2C98A", "stroke-width": 4 }),
    ...[468, 492, 516].map((y) => stroke(`M${262 + (y - 468) * 0.3},${y} Q320,${y + 10} ${378 - (y - 468) * 0.3},${y}`, "#E2C98A", 4, { cut: false })),
    el("ellipse", { cx: 262, cy: 300, rx: 34, ry: 18, fill: "#FFFFFF", opacity: 0.75, transform: "rotate(-24 262 300)", cut: false }),
    arms.map(([x, y, r]) => el("ellipse", { cx: x, cy: y, rx: 26, ry: 16, fill: skin, stroke: "#3E8A2E", "stroke-width": 5, transform: `rotate(${r} ${x} ${y})` })),
    ...[278, 362].map((x) => el("ellipse", { cx: x, cy: 584, rx: 30, ry: 16, fill: skin, stroke: "#3E8A2E", "stroke-width": 5 })),
    ...face(320, 372, faceKind, { spread: 44, mouth }),
    extra,
  );
}

export const dinoChar = {
  collection: "cute",
  character: { id: "dino", name: "Dino", blurb: "Small roar, big heart." },
  items: [
    {
      id: "rawr",
      label: "Rawr!",
      draw: (D) =>
        dino(D, {
          faceKind: "happy",
          mouth: "rawr",
          arms: [[190, 400, -50], [450, 400, 50]],
          extra: [stroke("M120,300 L150,318", "#3E8A2E", 7), stroke("M112,350 L146,356", "#3E8A2E", 7), stroke("M520,300 L490,318", "#3E8A2E", 7), stroke("M528,350 L494,356", "#3E8A2E", 7)],
        }),
    },
    {
      id: "love",
      label: "Love you",
      draw: (D) => dino(D, { faceKind: "smiley", mouth: "smile", arms: [[268, 470, 30], [372, 470, -30]], extra: [heart3d(D, 320, 470, 44), sparkle(476, 250, 16), sparkle(162, 270, 11, "#FFFFFF", "#86D96A")] }),
    },
  ],
};

