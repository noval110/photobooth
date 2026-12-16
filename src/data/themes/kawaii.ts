import type { Decoration, PhotoTemplate } from "../../types";
import { archClip, area, label, poly, slot, stacked, theme } from "./builders";

// --- Pink Diary: ruled paper, washi tape, doodles -----------------------------
const PDY_W = 600;
const PDY_H = 1800;
const diarySlots = stacked({ W: PDY_W, H: PDY_H, left: 60, top: 160, w: 480, h: 352, gap: 32 });
const TAPES = ["#F7A8BC", "#BBA7E8", "#FFD58A", "#9ED9C9"];
const diaryTape: Decoration[] = diarySlots.map((s, i): Decoration => {
  const left = i % 2 === 0;
  return {
    kind: "rect",
    x: left ? s.x + 0.005 : s.x + s.width - 0.005,
    y: s.y - 0.002,
    w: 96,
    h: 28,
    color: TAPES[i],
    rotate: left ? -32 : 32,
    opacity: 0.82,
  };
});
export const pinkDiary: PhotoTemplate = theme({
  id: "pink-diary",
  name: "Pink Diary",
  category: "kawaii",
  description: "A diary page: ruled paper, washi tape and doodled hearts.",
  width: PDY_W,
  height: PDY_H,
  background: "#FBE5EA",
  backgroundColor: "#FBE5EA",
  ink: "#3A2A36",
  slots: diarySlots,
  photo: { radius: 2 },
  frame: { padding: 10, bottomPadding: 10, color: "#FFFFFF", radius: 6, shadow: true },
  decorations: [
    { kind: "pattern", pattern: "ruled", color: "#F0BFCB", spacing: 36, size: 1.5, layer: "back" },
    { kind: "line", x1: 0.04, y1: 0.015, x2: 0.04, y2: 0.985, width: 2, color: "#E58FA6", dash: [10, 9], layer: "back" },
    { kind: "line", x1: 0.96, y1: 0.015, x2: 0.96, y2: 0.985, width: 2, color: "#E58FA6", dash: [10, 9], layer: "back" },
    { kind: "heart", x: 0.885, y: 0.045, size: 26, color: "#E07F99", rotate: 12 },
    { kind: "star", x: 0.93, y: 0.068, size: 16, color: "#FFC857", rotate: 10 },
    ...diaryTape,
    { kind: "heart", x: 0.95, y: 0.29, size: 20, color: "#E07F99", rotate: -14 },
    { kind: "star", x: 0.05, y: 0.51, size: 20, color: "#BBA7E8", rotate: 8 },
    { kind: "heart", x: 0.06, y: 0.72, size: 18, color: "#F7A8BC", rotate: 10 },
    label("xoxo", 0.83, 0.957, 34, "caveat", "#C95C7C", { weight: 600, rotate: -8 }),
    { kind: "heart", x: 0.43, y: 0.958, size: 16, color: "#EBA9B9" },
    { kind: "heart", x: 0.5, y: 0.955, size: 22, color: "#E07F99" },
    { kind: "heart", x: 0.57, y: 0.958, size: 16, color: "#EBA9B9" },
    label("{date}", 0.5, 0.9855, 24, "caveat", "#B5577A", { weight: 600, letterSpacing: 0.5, opacity: 0.85 }),
  ],
  text: { area: area(60, 44, 440, 84, PDY_W, PDY_H), fontSize: 60, minFontSize: 24, maxLines: 1 },
  defaults: { text: "dear diary,", font: "serif", align: "left" },
  tags: ["diary", "pink", "washi", "tape", "cute", "kawaii", "hearts", "journal"],
  badge: "popular",
  card: { stage: "#FDE3EA", accent: "#E07F99" },
  preview: { people: [0, 6, 3, 5] },
});

// --- Sweet Memories: strawberry milk, drips, sprinkles, cherries ---------------
const SM_W = 600;
const SM_H = 1800;
const drip: [number, number][] = [
  [0, 0], [600, 0], [600, 82], [560, 82], [548, 132], [530, 144], [512, 130], [500, 82], [440, 82], [430, 108],
  [415, 116], [402, 104], [395, 82], [330, 82], [320, 152], [300, 166], [282, 150], [275, 82], [200, 82], [192, 112],
  [178, 120], [166, 110], [160, 82], [90, 82], [80, 138], [62, 150], [46, 136], [40, 82], [0, 82],
];
const cherry = (x: number, y: number): Decoration[] => [
  { kind: "line", x1: x - 0.025, y1: y, x2: x + 0.005, y2: y - 0.025, width: 3, color: "#4F8A3C" },
  { kind: "line", x1: x + 0.03, y1: y + 0.003, x2: x + 0.005, y2: y - 0.025, width: 3, color: "#4F8A3C" },
  { kind: "dot", x: x - 0.025, y, size: 14, color: "#E8264A" },
  { kind: "dot", x: x + 0.03, y: y + 0.003, size: 14, color: "#E8264A" },
];
export const sweetMemories: PhotoTemplate = theme({
  id: "sweet-memories",
  name: "Sweet Memories",
  category: "kawaii",
  description: "Strawberry milk with a drippy top, rainbow sprinkles and cherries.",
  width: SM_W,
  height: SM_H,
  background: "#FFE3EC",
  backgroundColor: "#FFE3EC",
  ink: "#C2185B",
  slots: stacked({ W: SM_W, H: SM_H, left: 70, top: 236, w: 460, h: 318, gap: 36 }),
  photo: { radius: 44, border: { width: 8, color: "#FFFFFF" }, shadow: true },
  decorations: [
    { kind: "pattern", pattern: "confetti", color: "#FFFFFF", colors: ["#FF6B9D", "#7BD3FF", "#FFD23F", "#9BE7A0", "#FFFFFF"], spacing: 44, size: 13, layer: "back" },
    { kind: "polygon", points: poly(drip, SM_W, SM_H), color: "#FF8FB1" },
    label("sweet memories", 0.5, 0.104, 64, "caveat", "#C2185B", { weight: 600, rotate: -2 }),
    ...cherry(0.88, 0.2),
    ...cherry(0.12, 0.58),
    { kind: "heart", x: 0.92, y: 0.44, size: 30, color: "#FF6B9D", rotate: 14 },
    { kind: "heart", x: 0.08, y: 0.8, size: 26, color: "#FFFFFF", rotate: -12 },
    { kind: "sparkle", x: 0.9, y: 0.78, size: 28, color: "#FFFFFF" },
  ],
  text: { area: area(70, 1652, 460, 90, SM_W, SM_H), fontSize: 62, minFontSize: 24, maxLines: 1 },
  defaults: { text: "sugar rush", font: "caveat", align: "center" },
  tags: ["sweet", "strawberry", "milk", "dessert", "candy", "sprinkles", "pink", "cute"],
  card: { stage: "#FFD3E2", accent: "#C2185B" },
  preview: { people: [6, 0, 5, 9] },
});

// --- Sticker Book: die-cut prints and a sheet of stickers -----------------------
const SB_W = 1200;
const SB_H = 1500;
export const stickerBook: PhotoTemplate = theme({
  id: "sticker-book",
  name: "Sticker Book",
  category: "kawaii",
  description: "Die-cut photo stickers slapped on a page with rainbows and smileys.",
  width: SB_W,
  height: SB_H,
  background: "#FFFFFF",
  backgroundColor: "#FFFFFF",
  ink: "#24232A",
  slots: [
    slot(110, 210, 470, 400, SB_W, SB_H, { rotate: -5 }),
    slot(640, 180, 460, 420, SB_W, SB_H, { rotate: 4 }),
    slot(96, 700, 470, 430, SB_W, SB_H, { rotate: 3 }),
    slot(624, 690, 476, 410, SB_W, SB_H, { rotate: -4 }),
  ],
  photo: { radius: 18 },
  frame: { padding: 18, bottomPadding: 18, color: "#FFFFFF", radius: 32, shadow: true },
  decorations: [
    { kind: "pattern", pattern: "halftone", color: "#EAE6EF", spacing: 30, size: 3, layer: "back" },
    { kind: "rect", x: 0.2, y: 0.07, w: 380, h: 70, color: "#FF7AB6", radius: 35, rotate: -4 },
    label("sticker book", 0.2, 0.069, 46, "caveat", "#FFFFFF", { weight: 600, rotate: -4 }),
    { kind: "rainbow", x: 0.505, y: 0.505, size: 170, colors: ["#FF6B9D", "#FFB547", "#FFE066", "#7BD389", "#7BB8FF"], width: 12 },
    { kind: "smiley", x: 0.92, y: 0.08, size: 96, color: "#FFE066", rotate: 12 },
    { kind: "smiley", x: 0.07, y: 0.77, size: 80, color: "#7BB8FF", rotate: -14 },
    { kind: "star", x: 0.47, y: 0.13, size: 64, color: "#FFB547", rotate: -10, stroke: "#FFFFFF" },
    { kind: "heart", x: 0.94, y: 0.75, size: 70, color: "#FF5A8C", rotate: 16 },
    { kind: "flower", x: 0.5, y: 0.78, size: 64, color: "#C9A7FF", center: "#FFE066", rotate: 12 },
    { kind: "bubble", x: 0.72, y: 0.43, w: 0.16, h: 0.06, tail: { x: 0.7, y: 0.5 }, color: "#FFFFFF", stroke: { color: "#24232A", width: 4 } },
    label("omg!", 0.8, 0.46, 40, "comic", "#24232A", { letterSpacing: 2 }),
  ],
  text: { area: area(150, 1240, 900, 110, SB_W, SB_H), fontSize: 70, minFontSize: 28, maxLines: 1 },
  defaults: { text: "best day ever", font: "jakarta", align: "center" },
  tags: ["sticker", "kawaii", "cute", "rainbow", "smiley", "scrapbook", "collage", "fun"],
  badge: "new",
  card: { stage: "#F7F5FA", accent: "#FF7AB6" },
  preview: { people: [9, 0, 6, 4] },
});

// --- Pastel World: dreamy sky, clouds, rainbow, arched windows -----------------
const PW_W = 1200;
const PW_H = 1600;
const AW = 470;
const AH = 560;
const arch = archClip(AW, AH);
export const pastelWorld: PhotoTemplate = theme({
  id: "pastel-world",
  name: "Pastel World",
  category: "kawaii",
  description: "A cotton-candy sky with clouds and four arched windows.",
  width: PW_W,
  height: PW_H,
  background: { type: "linear", angle: 180, stops: [[0, "#BDE0FE"], [0.6, "#FFD6E8"], [1, "#FFF1C9"]] },
  backgroundColor: "#E8DDF5",
  ink: "#6E62B6",
  slots: [
    slot(100, 250, AW, AH, PW_W, PW_H, { clip: arch }),
    slot(630, 250, AW, AH, PW_W, PW_H, { clip: arch }),
    slot(100, 860, AW, AH, PW_W, PW_H, { clip: arch }),
    slot(630, 860, AW, AH, PW_W, PW_H, { clip: arch }),
  ],
  photo: { radius: 0, border: { width: 8, color: "#FFFFFF" }, shadow: true },
  decorations: [
    { kind: "rainbow", x: 0.5, y: 0.26, size: 900, colors: ["#FFC2D1", "#FFDDB0", "#FFF3B0", "#C8F0C8", "#C2DCFF", "#DCC8FF"], width: 26, opacity: 0.75, layer: "back" },
    { kind: "cloud", x: 0.14, y: 0.07, size: 220, color: "#FFFFFF", opacity: 0.9, layer: "back" },
    { kind: "cloud", x: 0.88, y: 0.12, size: 180, color: "#FFFFFF", opacity: 0.9, layer: "back" },
    { kind: "cloud", x: 0.5, y: 0.52, size: 150, color: "#FFFFFF", opacity: 0.85 },
    { kind: "pattern", pattern: "stars", color: "#FFFFFF", spacing: 60, size: 2.4, opacity: 0.9, layer: "back" },
    label("pastel world", 0.5, 0.075, 84, "caveat", "#6E62B6", { weight: 600 }),
    { kind: "star", x: 0.07, y: 0.62, size: 40, color: "#FFF3B0", points: 5, rotate: -10, stroke: "#FFFFFF" },
    { kind: "sparkle", x: 0.94, y: 0.6, size: 36, color: "#FFFFFF" },
  ],
  text: { area: area(150, 1450, 900, 100, PW_W, PW_H), fontSize: 70, minFontSize: 28, maxLines: 1 },
  defaults: { text: "floating on clouds", font: "caveat", align: "center" },
  tags: ["pastel", "clouds", "rainbow", "dreamy", "sky", "cute", "kawaii", "arch"],
  card: { stage: "#E6F0FF", accent: "#9C8CFF" },
  preview: { people: [3, 6, 0, 5] },
});

export const KAWAII = [pinkDiary, sweetMemories, stickerBook, pastelWorld];
