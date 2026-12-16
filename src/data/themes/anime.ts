import type { Decoration, PhotoTemplate } from "../../types";
import { area, grid, label, panel, slot, stacked, theme } from "./builders";

// --- Manga Panel: black & white page, screentone, speed lines ------------------
const MP_W = 1200;
const MP_H = 1800;
export const mangaPanel: PhotoTemplate = theme({
  id: "manga-panel",
  name: "Manga Panel",
  category: "anime",
  description: "A black-and-white manga page with screentone, speed lines and a BAM.",
  width: MP_W,
  height: MP_H,
  background: "#FFFFFF",
  backgroundColor: "#FFFFFF",
  ink: "#111111",
  slots: [
    panel([[60, 210], [1140, 210], [1140, 700], [60, 760]], MP_W, MP_H),
    panel([[60, 790], [560, 762], [520, 1260], [60, 1260]], MP_W, MP_H),
    panel([[590, 760], [1140, 730], [1140, 1260], [550, 1260]], MP_W, MP_H),
    panel([[60, 1290], [1140, 1290], [1140, 1640], [60, 1640]], MP_W, MP_H),
  ],
  photo: { radius: 0, border: { width: 10, color: "#111111" } },
  decorations: [
    { kind: "pattern", pattern: "halftone", color: "#111111", spacing: 13, size: 2.4, opacity: 0.22, layer: "back" },
    { kind: "pattern", pattern: "rays", color: "#111111", spacing: 3, opacity: 0.85, area: { x: 0.62, y: 0, width: 0.38, height: 0.11 } },
    label("SNAP DAYS", 0.05, 0.058, 120, "comic", "#111111", { align: "left", letterSpacing: 4, rotate: -2 }),
    { kind: "rect", x: 0.84, y: 0.06, w: 190, h: 52, color: "#111111" },
    label("VOL. 01", 0.84, 0.06, 24, "mono", "#FFFFFF", { weight: 700, letterSpacing: 4 }),
    {
      kind: "burst",
      x: 0.86,
      y: 0.395,
      size: 210,
      spikes: 16,
      color: "#FFFFFF",
      stroke: { color: "#111111", width: 6 },
      rotate: 8,
      text: "BAM!",
      textColor: "#FFFFFF",
      font: "comic",
      textSize: 66,
    },
    { kind: "bubble", x: 0.06, y: 0.925, w: 0.62, h: 0.062, tail: { x: 0.24, y: 0.895 }, color: "#FFFFFF", stroke: { color: "#111111", width: 6 } },
    label("CH. 01 · {date}", 0.94, 0.956, 18, "mono", "#111111", { weight: 700, align: "right", letterSpacing: 3 }),
  ],
  text: { area: area(110, 1676, 640, 90, MP_W, MP_H), fontSize: 64, minFontSize: 26, maxLines: 1, uppercase: true },
  defaults: { text: "to be continued", font: "comic", align: "center" },
  tags: ["manga", "anime", "comic", "black", "white", "panels", "screentone"],
  badge: "popular",
  card: { stage: "#EDEDED", accent: "#111111" },
  preview: { filter: "grayscale", people: [7, 1, 5, 2] },
});

// --- School Days: grid-paper notebook with cherry blossoms ---------------------
const SD_W = 600;
const SD_H = 1800;
const SD_BLUE = "#2B4C8C";
const sdSlots = stacked({ W: SD_W, H: SD_H, left: 92, top: 196, w: 466, h: 324, gap: 36 });
const blossoms: [number, number, number, number][] = [
  [0.07, 0.15, 30, 10],
  [0.94, 0.27, 36, -20],
  [0.06, 0.43, 24, 30],
  [0.95, 0.6, 30, 5],
  [0.08, 0.76, 34, -12],
  [0.93, 0.9, 26, 18],
];
export const schoolDays: PhotoTemplate = theme({
  id: "school-days",
  name: "School Days",
  category: "anime",
  description: "A notebook page from class 1-A, taped photos and cherry blossoms.",
  width: SD_W,
  height: SD_H,
  background: "#F5F9FF",
  backgroundColor: "#F5F9FF",
  ink: SD_BLUE,
  slots: sdSlots,
  photo: { radius: 2 },
  frame: { padding: 8, bottomPadding: 8, color: "#FFFFFF", radius: 3, shadow: true },
  decorations: [
    { kind: "pattern", pattern: "grid", color: "#9DBBEA", spacing: 24, size: 1, opacity: 0.45, layer: "back" },
    { kind: "line", x1: 0.11, y1: 0, x2: 0.11, y2: 1, width: 2.5, color: "#F08080", layer: "back" },
    ...sdSlots.map((s, i): Decoration => ({
      kind: "rect",
      x: s.x + s.width / 2,
      y: s.y - 0.002,
      w: 110,
      h: 30,
      color: ["#FFD58A", "#BFE3D8", "#F7C4D0", "#C9BCEB"][i],
      rotate: i % 2 ? 4 : -4,
      opacity: 0.85,
    })),
    ...blossoms.map(([x, y, size, rotate]): Decoration => ({ kind: "flower", x, y, size, color: "#FFC0D3", center: "#FF8FB1", rotate })),
    { kind: "dot", x: 0.13, y: 0.052, size: 30, color: "#FF8FB1" },
    label("1-A", 0.13, 0.052, 22, "bold", "#FFFFFF"),
    label("school days", 0.6, 0.054, 66, "caveat", SD_BLUE, { weight: 600, rotate: -3 }),
    { kind: "star", x: 0.93, y: 0.04, size: 28, color: "#FFD23F", rotate: 12, stroke: SD_BLUE },
    label("{date}", 0.5, 0.982, 22, "caveat", SD_BLUE, { weight: 600, opacity: 0.75 }),
  ],
  text: { area: area(92, 1640, 466, 90, SD_W, SD_H), fontSize: 60, minFontSize: 24, maxLines: 1 },
  defaults: { text: "after school club", font: "caveat", align: "center" },
  tags: ["school", "anime", "notebook", "sakura", "cherry", "blossom", "class", "uniform"],
  card: { stage: "#E8F0FF", accent: SD_BLUE },
  preview: { people: [3, 6, 0, 9] },
});

// --- Chibi World: candy-yellow polka dots and thick cartoon outlines ------------
const CW_W = 1200;
const CW_H = 1500;
const CW_INK = "#2B2140";
export const chibiWorld: PhotoTemplate = theme({
  id: "chibi-world",
  name: "Chibi World",
  category: "anime",
  description: "Squishy rounded frames, thick outlines, smileys and sparkles.",
  width: CW_W,
  height: CW_H,
  background: "#FFE66D",
  backgroundColor: "#FFE66D",
  ink: CW_INK,
  slots: grid({ W: CW_W, H: CW_H, left: 90, top: 250, w: 490, h: 440, gapX: 40, gapY: 46 }),
  photo: { radius: 72, border: { width: 9, color: CW_INK }, offsetShadow: { x: 16, y: 16, color: "#FF7AB6" } },
  decorations: [
    { kind: "pattern", pattern: "halftone", color: "#FFFFFF", spacing: 74, size: 15, opacity: 0.7, layer: "back" },
    label("CHIBI WORLD", 0.5, 0.085, 96, "bold", "#FFFFFF", { letterSpacing: 4, effect: { stroke: { color: CW_INK, width: 12 }, shadow: { color: "#FF7AB6", x: 6, y: 7 } } }),
    { kind: "smiley", x: 0.075, y: 0.17, size: 80, color: "#FF9FD0", rotate: -14 },
    { kind: "smiley", x: 0.93, y: 0.79, size: 92, color: "#7BD3FF", rotate: 12 },
    { kind: "star", x: 0.93, y: 0.16, size: 64, color: "#7BD3FF", rotate: 14, stroke: CW_INK },
    { kind: "star", x: 0.5, y: 0.495, size: 54, color: "#FFFFFF", rotate: -8, stroke: CW_INK },
    { kind: "heart", x: 0.06, y: 0.8, size: 54, color: "#FF5A8C", rotate: -18 },
    { kind: "sparkle", x: 0.22, y: 0.16, size: 34, color: "#FFFFFF" },
    { kind: "sparkle", x: 0.8, y: 0.15, size: 26, color: "#FFFFFF" },
  ],
  text: { area: area(150, 1236, 900, 110, CW_W, CW_H), fontSize: 72, minFontSize: 28, maxLines: 1 },
  defaults: { text: "kawaii overload", font: "bold", align: "center" },
  tags: ["chibi", "anime", "cute", "kawaii", "yellow", "cartoon", "smiley", "polka"],
  badge: "new",
  card: { stage: "#FFF3B0", accent: "#FF7AB6" },
  preview: { people: [9, 0, 4, 6] },
});

// --- Anime Poster: one hero shot + three stills, sunset sky --------------------
const AP_W = 1200;
const AP_H = 1700;
export const animePoster: PhotoTemplate = theme({
  id: "anime-poster",
  name: "Anime Poster",
  category: "anime",
  description: "A season key-visual: one big hero shot, three stills, sunset sky.",
  width: AP_W,
  height: AP_H,
  background: { type: "linear", angle: 180, stops: [[0, "#FFB86B"], [0.55, "#FF6F91"], [1, "#6A4C93"]] },
  backgroundColor: "#FF6F91",
  ink: "#FFFFFF",
  slots: [
    slot(70, 200, 1060, 840, AP_W, AP_H),
    slot(70, 1080, 340, 290, AP_W, AP_H),
    slot(430, 1080, 340, 290, AP_W, AP_H),
    slot(790, 1080, 340, 290, AP_W, AP_H),
  ],
  photo: { radius: 6, border: { width: 6, color: "#FFFFFF" } },
  decorations: [
    { kind: "dot", x: 0.8, y: 0.11, size: 120, color: "#FFE3A3", glow: 60, layer: "back" },
    { kind: "cloud", x: 0.2, y: 0.06, size: 220, color: "#FFFFFF", opacity: 0.55, layer: "back" },
    { kind: "cloud", x: 0.6, y: 0.09, size: 160, color: "#FFFFFF", opacity: 0.4, layer: "back" },
    label("SUMMER EPISODE", 0.06, 0.068, 62, "serif", "#FFFFFF", { align: "left", letterSpacing: 2, effect: { shadow: { color: "#B4446C", x: 3, y: 4 } } }),
    { kind: "rect", x: 0.88, y: 0.068, w: 160, h: 64, color: "#FFFFFF", radius: 32 },
    label("EP.04", 0.88, 0.068, 34, "bold", "#FF6F91", { letterSpacing: 2 }),
    label("SEASON 01", 0.03, 0.39, 26, "bold", "#FFFFFF", { rotate: -90, letterSpacing: 10 }),
    { kind: "polygon", points: [[0.66, 0.6], [1, 0.52], [1, 0.545], [0.7, 0.61]], color: "#FFFFFF", opacity: 0.9 },
    { kind: "sparkle", x: 0.9, y: 0.58, size: 46, color: "#FFFFFF" },
    label("{date} · ANGELICASTUDIO ANIMATION", 0.5, 0.965, 16, "mono", "#FFFFFF", { letterSpacing: 4, opacity: 0.65 }),
  ],
  text: { area: area(70, 1410, 1060, 120, AP_W, AP_H), fontSize: 80, minFontSize: 30, maxLines: 1, effect: { shadow: { color: "#6A4C93", x: 4, y: 5 } } },
  defaults: { text: "our summer story", font: "serif", align: "center" },
  tags: ["anime", "poster", "sunset", "episode", "season", "cinematic", "sky"],
  card: { stage: "#3D2A5C", accent: "#FF6F91" },
  preview: { people: [6, 7, 0, 3] },
});

export const ANIME = [mangaPanel, schoolDays, chibiWorld, animePoster];
