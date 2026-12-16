import type { Decoration, PhotoTemplate } from "../../types";
import { area, grid, label, poly, stacked, theme } from "./builders";

// --- Summer Vibes: sky to sea, sun, waves, hibiscus -----------------------------
const SV_W = 600;
const SV_H = 1800;
const SUN_ORANGE = "#FF6B35";
export const summerVibes: PhotoTemplate = theme({
  id: "summer-vibes",
  name: "Summer Vibes",
  category: "seasonal",
  description: "Sky-to-sea gradient, a blazing sun, waves and hibiscus flowers.",
  width: SV_W,
  height: SV_H,
  background: { type: "linear", angle: 180, stops: [[0, "#7FD3FF"], [0.5, "#BDEBFF"], [0.82, "#FFE8B0"], [1, "#FFD08A"]] },
  backgroundColor: "#BDEBFF",
  ink: SUN_ORANGE,
  slots: stacked({ W: SV_W, H: SV_H, left: 60, top: 196, w: 480, h: 326, gap: 34 }),
  photo: { radius: 28, border: { width: 8, color: "#FFFFFF" }, shadow: true },
  decorations: [
    { kind: "burst", x: 0.85, y: 0.06, size: 150, spikes: 16, color: "#FFD23F" },
    { kind: "dot", x: 0.85, y: 0.06, size: 44, color: "#FFE980" },
    { kind: "pattern", pattern: "waves", color: "#FFFFFF", spacing: 28, size: 7, opacity: 0.75, area: { x: 0, y: 0.905, width: 1, height: 0.095 } },
    label("summer vibes", 0.4, 0.056, 56, "bold", SUN_ORANGE, { letterSpacing: 1, rotate: -3, effect: { stroke: { color: "#FFFFFF", width: 7 } } }),
    { kind: "flower", x: 0.08, y: 0.27, size: 60, color: "#FF6B9D", center: "#FFD23F", rotate: 10 },
    { kind: "flower", x: 0.93, y: 0.47, size: 52, color: "#FF8A3D", center: "#FFF27A", rotate: -14 },
    { kind: "flower", x: 0.07, y: 0.67, size: 46, color: "#FF6B9D", center: "#FFD23F", rotate: 24 },
    { kind: "sparkle", x: 0.92, y: 0.86, size: 26, color: "#FFFFFF" },
  ],
  text: { area: area(50, 1660, 500, 80, SV_W, SV_H), fontSize: 50, minFontSize: 20, maxLines: 1, effect: { stroke: { color: "#FFFFFF", width: 6 } } },
  defaults: { text: "salty hair, don't care", font: "bold", align: "center" },
  tags: ["summer", "beach", "sun", "sea", "waves", "holiday", "tropical", "vacation"],
  card: { stage: "#DDF3FF", accent: SUN_ORANGE },
  preview: { people: [4, 2, 9, 0] },
});

// --- Birthday Party: bunting, balloons, confetti ------------------------------
const BD_W = 1200;
const BD_H = 1500;
const PARTY = ["#FFD23F", "#FF4F9A", "#5CF2FF", "#9BE7A0", "#FF8A3D"];
export const birthdayParty: PhotoTemplate = theme({
  id: "birthday-party",
  name: "Birthday Party",
  category: "seasonal",
  description: "Bunting, balloons and a confetti storm. Make a wish!",
  width: BD_W,
  height: BD_H,
  background: { type: "radial", x: 0.5, y: 0.3, radius: 0.85, stops: [[0, "#4C2A85"], [1, "#1F1040"]] },
  backgroundColor: "#33195E",
  ink: "#FFFFFF",
  slots: grid({ W: BD_W, H: BD_H, left: 110, top: 300, w: 470, h: 390, gapX: 40, gapY: 40 }),
  photo: { radius: 20, border: { width: 8, color: "#FFFFFF" } },
  decorations: [
    { kind: "pattern", pattern: "confetti", color: "#FFFFFF", colors: PARTY, spacing: 58, size: 16, opacity: 0.85, layer: "back" },
    { kind: "bunting", x1: 0, y1: 0.02, x2: 1, y2: 0.02, count: 11, size: 70, colors: PARTY },
    label("HAPPY BIRTHDAY", 0.5, 0.14, 88, "bold", "#FFD23F", { letterSpacing: 3, effect: { shadow: { color: "#FF4F9A", x: 6, y: 6 } } }),
    { kind: "balloon", x: 0.06, y: 0.42, size: 90, color: "#FF4F9A" },
    { kind: "balloon", x: 0.95, y: 0.34, size: 84, color: "#5CF2FF" },
    { kind: "balloon", x: 0.93, y: 0.76, size: 96, color: "#FFD23F" },
    { kind: "star", x: 0.5, y: 0.53, size: 52, color: "#FFD23F", rotate: -8 },
    label("{date}", 0.5, 0.965, 16, "mono", "#FFFFFF", { letterSpacing: 6, opacity: 0.6 }),
  ],
  text: { area: area(150, 1210, 900, 120, BD_W, BD_H), fontSize: 76, minFontSize: 28, maxLines: 1, effect: { glow: { color: "#FF4F9A", blur: 14 } } },
  defaults: { text: "make a wish", font: "bold", align: "center" },
  tags: ["birthday", "party", "balloons", "confetti", "celebration", "cake", "bunting"],
  badge: "popular",
  card: { stage: "#2E1A5C", accent: "#FFD23F" },
  preview: { people: [9, 6, 4, 0] },
});

// --- Graduation: navy & gold, caps, seal with the current year ---------------
const GR_W = 1200;
const GR_H = 1500;
const GR_GOLD = "#E8C468";
const cap = (cx: number, cy: number, s: number, rot: number): Decoration[] => [
  { kind: "rect", x: cx / GR_W, y: (cy + s * 0.32) / GR_H, w: s * 1.1, h: s * 0.5, color: "#0B0B12", radius: 6, rotate: rot },
  { kind: "polygon", points: poly([[cx, cy - s * 0.45], [cx + s, cy], [cx, cy + s * 0.45], [cx - s, cy]], GR_W, GR_H), color: "#111119" },
  { kind: "line", x1: cx / GR_W, y1: cy / GR_H, x2: (cx + s * 0.75) / GR_W, y2: (cy + s * 0.65) / GR_H, width: 4, color: GR_GOLD },
  { kind: "dot", x: (cx + s * 0.75) / GR_W, y: (cy + s * 0.68) / GR_H, size: 8, color: GR_GOLD },
];
export const graduation: PhotoTemplate = theme({
  id: "graduation",
  name: "Graduation",
  category: "seasonal",
  description: "Navy and gold, flying caps and a seal for the class of this year.",
  width: GR_W,
  height: GR_H,
  background: { type: "linear", angle: 180, stops: [[0, "#0F2350"], [1, "#1B3A7A"]] },
  backgroundColor: "#152E64",
  ink: "#FFFFFF",
  slots: grid({ W: GR_W, H: GR_H, left: 110, top: 300, w: 470, h: 370, gapX: 40, gapY: 50 }),
  photo: { radius: 4 },
  frame: { padding: 14, bottomPadding: 14, color: "#FFFFFF", radius: 4, shadow: true },
  decorations: [
    { kind: "pattern", pattern: "confetti", color: GR_GOLD, colors: [GR_GOLD, "#FFFFFF"], spacing: 90, size: 12, opacity: 0.55, layer: "back" },
    ...cap(140, 110, 70, -12),
    ...cap(1060, 140, 58, 14),
    label("CLASS OF {year}", 0.5, 0.09, 92, "serif", GR_GOLD, { letterSpacing: 6, effect: { gradient: ["#FFF0C2", "#E8C468", "#A9832E"] } }),
    label("congratulations, graduate", 0.5, 0.145, 42, "caveat", "#FFFFFF", { weight: 600 }),
    { kind: "burst", x: 0.88, y: 0.83, size: 170, spikes: 22, color: GR_GOLD, stroke: { color: "#A9832E", width: 3 }, rotate: 8 },
    label("{year}", 0.88, 0.83, 34, "bold", "#0F2350", { rotate: 8 }),
    { kind: "rect", x: 0.84, y: 0.9, w: 40, h: 110, color: "#C8102E", rotate: 18 },
    { kind: "rect", x: 0.9, y: 0.9, w: 40, h: 110, color: "#C8102E", rotate: -14 },
  ],
  text: { area: area(130, 1180, 760, 110, GR_W, GR_H), fontSize: 66, minFontSize: 26, maxLines: 1 },
  defaults: { text: "we did it!", font: "serif", align: "center" },
  tags: ["graduation", "school", "class", "cap", "gold", "navy", "celebration", "diploma"],
  card: { stage: "#162C5E", accent: GR_GOLD },
  preview: { people: [3, 8, 2, 7] },
});

// --- Christmas: candy-cane bands, ornaments, snow -------------------------------
const XM_W = 600;
const XM_H = 1800;
const XM_GOLD = "#E8C468";
const ornament = (x: number, len: number, color: string): Decoration[] => [
  { kind: "line", x1: x, y1: 0, x2: x, y2: len, width: 2, color: XM_GOLD, opacity: 0.8 },
  { kind: "rect", x, y: len + 0.006, w: 14, h: 10, color: XM_GOLD, radius: 2 },
  { kind: "dot", x, y: len + 0.02, size: 22, color },
  { kind: "dot", x: x - 0.012, y: len + 0.015, size: 5, color: "#FFFFFF", opacity: 0.6 },
];
export const christmas: PhotoTemplate = theme({
  id: "christmas",
  name: "Christmas",
  category: "seasonal",
  description: "Candy-cane edges, hanging ornaments and a gentle snowfall.",
  width: XM_W,
  height: XM_H,
  background: { type: "linear", angle: 180, stops: [[0, "#0F3D2E"], [1, "#082219"]] },
  backgroundColor: "#0C3125",
  ink: "#F5E6C8",
  slots: stacked({ W: XM_W, H: XM_H, left: 76, top: 220, w: 448, h: 310, gap: 34 }),
  photo: { radius: 10, border: { width: 4, color: XM_GOLD } },
  decorations: [
    { kind: "rect", x: 0.03, y: 0.5, w: 36, h: 1800, color: "#FFFFFF", layer: "back" },
    { kind: "rect", x: 0.97, y: 0.5, w: 36, h: 1800, color: "#FFFFFF", layer: "back" },
    { kind: "pattern", pattern: "stripes", color: "#E8264A", spacing: 34, size: 13, layer: "back", area: { x: 0, y: 0, width: 0.06, height: 1 } },
    { kind: "pattern", pattern: "stripes", color: "#E8264A", spacing: 34, size: 13, layer: "back", area: { x: 0.94, y: 0, width: 0.06, height: 1 } },
    { kind: "pattern", pattern: "stars", color: "#FFFFFF", spacing: 38, size: 2.2, opacity: 0.85, layer: "back" },
    ...ornament(0.22, 0.03, "#E8264A"),
    ...ornament(0.38, 0.018, XM_GOLD),
    ...ornament(0.62, 0.024, "#3FA34D"),
    ...ornament(0.78, 0.034, "#E8264A"),
    label("Merry & Bright", 0.5, 0.098, 54, "serif", XM_GOLD, { letterSpacing: 1, effect: { gradient: ["#FFF0C2", "#E8C468", "#B08A35"] } }),
    { kind: "star", x: 0.5, y: 0.495, size: 30, color: XM_GOLD },
    label("{date}", 0.5, 0.977, 16, "mono", XM_GOLD, { letterSpacing: 6, opacity: 0.6 }),
  ],
  text: { area: area(70, 1612, 460, 92, XM_W, XM_H), fontSize: 54, minFontSize: 22, maxLines: 1 },
  defaults: { text: "home for the holidays", font: "serif", align: "center" },
  tags: ["christmas", "holiday", "winter", "snow", "festive", "ornament", "december", "xmas"],
  card: { stage: "#123D2F", accent: "#E8264A" },
  preview: { people: [6, 3, 0, 9] },
});

export const SEASONAL = [summerVibes, birthdayParty, graduation, christmas];
