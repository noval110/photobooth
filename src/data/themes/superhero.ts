/**
 * SUPERHERO — original hero concepts only.
 * No franchise characters, costumes, logos or likenesses are reproduced here.
 * Licensed artwork can be supplied later through src/data/templateAssets.ts.
 */
import type { Decoration, PhotoTemplate } from "../../types";
import { area, label, panel, poly, row, skewClip, slot, theme } from "./builders";

// --- Web Hero: red/blue comic cover, abstract web motif, diagonal panels -----
const WH_W = 1200;
const WH_H = 1500;
const NAVY = "#0D1B4C";
export const webHero: PhotoTemplate = theme({
  id: "web-hero",
  name: "Web Hero",
  category: "superhero",
  description: "Red-and-blue comic cover with slanted panels and a web of action.",
  width: WH_W,
  height: WH_H,
  background: "#D7263D",
  backgroundColor: "#D7263D",
  ink: NAVY,
  slots: [
    panel([[60, 300], [628, 300], [588, 780], [60, 760]], WH_W, WH_H),
    panel([[652, 300], [1140, 300], [1140, 800], [612, 780]], WH_W, WH_H),
    panel([[60, 784], [548, 802], [608, 1290], [60, 1290]], WH_W, WH_H),
    panel([[572, 803], [1140, 824], [1140, 1290], [632, 1290]], WH_W, WH_H),
  ],
  photo: { radius: 0, border: { width: 9, color: NAVY } },
  decorations: [
    { kind: "pattern", pattern: "web", color: "#FFFFFF", spacing: 18, size: 9, opacity: 0.2, layer: "back", area: { x: 0.35, y: -0.35, width: 1.1, height: 0.9 } },
    { kind: "pattern", pattern: "halftone", color: "#8E0F22", spacing: 22, size: 4.5, opacity: 0.45, layer: "back", area: { x: 0, y: 0.55, width: 1, height: 0.45 } },
    { kind: "polygon", points: poly([[0, 40], [1200, 0], [1200, 210], [0, 262]], WH_W, WH_H), color: "#1F4FBF", layer: "back" },
    { kind: "rect", x: 0.115, y: 0.03, w: 210, h: 50, color: NAVY, rotate: -3 },
    label("ISSUE #01", 0.115, 0.03, 24, "mono", "#FFFFFF", { weight: 700, letterSpacing: 2, rotate: -3 }),
    label("{date}", 0.95, 0.03, 22, "mono", "#FFFFFF", { weight: 700, align: "right", letterSpacing: 1 }),
    label("WEB HERO", 0.5, 0.115, 176, "comic", "#FFFFFF", {
      letterSpacing: 6,
      rotate: -2.5,
      effect: { shadow: { color: NAVY, x: 10, y: 10 }, stroke: { color: NAVY, width: 10 } },
    }),
    { kind: "burst", x: 0.9, y: 0.215, size: 220, spikes: 14, color: "#FFFFFF", stroke: { color: NAVY, width: 7 }, rotate: 10, text: "SNAP!", textColor: "#D7263D", font: "comic", textSize: 64 },
    { kind: "burst", x: 0.095, y: 0.835, size: 196, spikes: 12, color: "#FFD23F", stroke: { color: NAVY, width: 7 }, rotate: -12, text: "WHAM!", textColor: "#1F4FBF", font: "comic", textSize: 54 },
    { kind: "bubble", x: 0.06, y: 0.876, w: 0.63, h: 0.104, tail: { x: 0.3, y: 0.84 }, color: "#FFFFFF", stroke: { color: NAVY, width: 7 } },
    { kind: "rect", x: 0.835, y: 0.928, w: 280, h: 118, color: NAVY, rotate: 2 },
    label("ANGELICA", 0.835, 0.913, 46, "comic", "#FFFFFF", { letterSpacing: 2, rotate: 2 }),
    label("STUDIO COMICS", 0.835, 0.948, 20, "mono", "#7FB0FF", { weight: 700, letterSpacing: 3, rotate: 2 }),
  ],
  text: { area: area(110, 1330, 640, 116, WH_W, WH_H), fontSize: 78, minFontSize: 34, maxLines: 2, uppercase: true },
  defaults: { text: "with great selfies…", font: "comic", align: "center" },
  tags: ["comic", "web", "spider", "red", "blue", "action", "cover", "pow"],
  badge: "popular",
  card: { stage: "#14245C", accent: "#D7263D" },
  preview: { people: [4, 1, 7, 0] },
});

// --- Dark Vigilante: black & muted gold, cinematic art-deco editorial --------
const DV_W = 1200;
const DV_H = 1500;
const GOLD = "#C9A85A";
const decoCorner = (cx: number, cy: number, sx: 1 | -1, sy: 1 | -1): Decoration => ({
  kind: "polygon",
  points: poly(
    [
      [cx, cy],
      [cx + sx * 90, cy],
      [cx + sx * 90, cy + sy * 10],
      [cx + sx * 10, cy + sy * 10],
      [cx + sx * 10, cy + sy * 90],
      [cx, cy + sy * 90],
    ],
    DV_W,
    DV_H,
  ),
  color: GOLD,
});
export const darkVigilante: PhotoTemplate = theme({
  id: "dark-vigilante",
  name: "Dark Vigilante",
  category: "superhero",
  description: "A noir hero poster in black and muted gold. Very mysterious.",
  width: DV_W,
  height: DV_H,
  background: { type: "radial", x: 0.5, y: 0.35, radius: 0.75, stops: [[0, "#26231D"], [1, "#09090A"]] },
  backgroundColor: "#141311",
  ink: GOLD,
  slots: [
    slot(130, 310, 440, 440, DV_W, DV_H),
    slot(630, 310, 440, 440, DV_W, DV_H),
    slot(130, 810, 440, 440, DV_W, DV_H),
    slot(630, 810, 440, 440, DV_W, DV_H),
  ],
  photo: { radius: 0, border: { width: 3, color: GOLD } },
  decorations: [
    { kind: "polygon", points: poly([[600, 1500], [-200, 0], [260, 0]], DV_W, DV_H), color: "#E9D9A6", opacity: 0.05, layer: "back" },
    { kind: "polygon", points: poly([[600, 1500], [940, 0], [1400, 0]], DV_W, DV_H), color: "#E9D9A6", opacity: 0.05, layer: "back" },
    {
      kind: "polygon",
      points: poly([[0, 1500], [0, 1380], [90, 1380], [90, 1330], [170, 1330], [170, 1400], [260, 1400], [260, 1300], [330, 1300], [330, 1360], [430, 1360], [430, 1280], [500, 1280], [500, 1390], [700, 1390], [700, 1310], [780, 1310], [780, 1370], [880, 1370], [880, 1290], [960, 1290], [960, 1350], [1060, 1350], [1060, 1320], [1200, 1320], [1200, 1500]], DV_W, DV_H),
      color: "#050505",
      layer: "back",
    },
    { kind: "rect", x: 0.5, y: 0.5, w: 1130, h: 1430, color: "rgba(0,0,0,0)", stroke: { color: GOLD, width: 3 }, layer: "back" },
    { kind: "rect", x: 0.5, y: 0.5, w: 1100, h: 1400, color: "rgba(0,0,0,0)", stroke: { color: GOLD, width: 1.2 }, layer: "back", opacity: 0.7 },
    decoCorner(50, 50, 1, 1),
    decoCorner(1150, 50, -1, 1),
    decoCorner(50, 1450, 1, -1),
    decoCorner(1150, 1450, -1, -1),
    label("THE VIGILANTE", 0.5, 0.105, 96, "serif", GOLD, {
      letterSpacing: 12,
      effect: { gradient: ["#F6E7B5", "#C9A85A", "#8A6A2A"] },
    }),
    label("— CHAPTER ONE —", 0.5, 0.165, 18, "mono", GOLD, { weight: 700, letterSpacing: 10, opacity: 0.75 }),
    { kind: "star", x: 0.5, y: 0.5, size: 40, color: GOLD, points: 4 },
    label("{date}", 0.5, 0.955, 16, "mono", GOLD, { letterSpacing: 8, opacity: 0.6 }),
  ],
  text: { area: area(150, 1265, 900, 80, DV_W, DV_H), fontSize: 54, minFontSize: 22, maxLines: 1, effect: { gradient: ["#F6E7B5", "#C9A85A"] } },
  defaults: { text: "the night is ours", font: "serif", align: "center" },
  tags: ["dark", "noir", "bat", "night", "gold", "black", "poster", "mystery"],
  badge: "popular",
  card: { stage: "#151412", accent: GOLD },
  preview: { filter: "grayscale", people: [8, 3, 2, 7] },
});

// --- Cosmic Guardian: porthole photos floating through a nebula -------------
const CG_W = 600;
const CG_H = 1800;
const CYAN = "#5CF2FF";
export const cosmicGuardian: PhotoTemplate = theme({
  id: "cosmic-guardian",
  name: "Cosmic Guardian",
  category: "superhero",
  description: "Guarding the galaxy through four glowing portholes.",
  width: CG_W,
  height: CG_H,
  background: { type: "radial", x: 0.5, y: 0.35, radius: 0.7, stops: [[0, "#43218A"], [0.55, "#170B3B"], [1, "#05030F"]] },
  backgroundColor: "#170B3B",
  ink: "#D8F9FF",
  slots: [0, 1, 2, 3].map((i) => slot(120, 186 + i * 384, 360, 360, CG_W, CG_H)),
  photo: { radius: 180, border: { width: 5, color: CYAN }, glow: { color: CYAN, blur: 26 } },
  decorations: [
    { kind: "pattern", pattern: "stars", color: "#FFFFFF", spacing: 40, size: 1.6, opacity: 0.8, layer: "back" },
    { kind: "line", x1: 0.5, y1: 0.09, x2: 0.5, y2: 0.95, width: 2, color: CYAN, dash: [6, 12], opacity: 0.45, layer: "back" },
    { kind: "dot", x: 0.86, y: 0.1, size: 26, color: "#FF8FB1", glow: 20 },
    { kind: "line", x1: 0.76, y1: 0.112, x2: 0.96, y2: 0.088, width: 4, color: "#FFD3E0" },
    { kind: "dot", x: 0.12, y: 0.9, size: 14, color: "#7DFFCB", glow: 14 },
    label("COSMIC", 0.5, 0.044, 56, "bold", "#FFFFFF", { letterSpacing: 4, effect: { gradient: ["#FFFFFF", "#9EE8FF", "#C59BFF"], glow: { color: CYAN, blur: 16 } } }),
    label("GUARDIAN", 0.5, 0.081, 18, "mono", CYAN, { weight: 700, letterSpacing: 12 }),
    { kind: "sparkle", x: 0.1, y: 0.3, size: 30, color: "#FFFFFF" },
    { kind: "star", x: 0.9, y: 0.52, size: 28, color: "#C59BFF", points: 4, rotate: 20 },
    { kind: "sparkle", x: 0.12, y: 0.7, size: 24, color: CYAN },
  ],
  text: { area: area(40, 1712, 520, 76, CG_W, CG_H), fontSize: 40, minFontSize: 16, maxLines: 1, effect: { glow: { color: CYAN, blur: 14 } } },
  defaults: { text: "to infinity", font: "bold", align: "center" },
  tags: ["space", "galaxy", "stars", "cosmic", "planet", "guardian", "neon"],
  badge: "new",
  card: { stage: "#1A0F3D", accent: CYAN },
  preview: { people: [5, 0, 9, 3] },
});

// --- Speed Force: a landscape strip of slanted, lightning-fast panels -------
const SF_W = 2000;
const SF_H = 900;
export const speedForce: PhotoTemplate = theme({
  id: "speed-force",
  name: "Speed Force",
  category: "superhero",
  description: "A wide, high-voltage strip. Slanted panels, speed lines, lightning.",
  width: SF_W,
  height: SF_H,
  background: { type: "linear", angle: 100, stops: [[0, "#FFB300"], [0.5, "#FF6A00"], [1, "#E8262E"]] },
  backgroundColor: "#FF6A00",
  ink: "#1A1A1A",
  slots: row({ W: SF_W, H: SF_H, left: 90, top: 180, w: 440, h: 540, gap: 20 }).map((s) => ({ ...s, clip: skewClip(0.14) })),
  photo: { radius: 0, border: { width: 8, color: "#1A1A1A" } },
  decorations: [
    { kind: "pattern", pattern: "stripes", color: "#FFFFFF", spacing: 70, size: 14, opacity: 0.14, layer: "back" },
    {
      kind: "polygon",
      points: poly([[1780, 20], [1700, 120], [1745, 120], [1690, 210], [1820, 90], [1772, 90], [1830, 20]], SF_W, SF_H),
      color: "#FFF27A",
      stroke: { color: "#1A1A1A", width: 4 },
    },
    {
      kind: "polygon",
      points: poly([[60, 760], [20, 820], [44, 820], [14, 880], [96, 800], [70, 800], [104, 760]], SF_W, SF_H),
      color: "#FFFFFF",
      stroke: { color: "#1A1A1A", width: 3 },
    },
    label("SPEED FORCE", 0.045, 0.105, 120, "comic", "#FFFFFF", {
      align: "left",
      letterSpacing: 6,
      rotate: -2,
      effect: { shadow: { color: "#1A1A1A", x: 8, y: 8 }, stroke: { color: "#1A1A1A", width: 8 } },
    }),
    label("{date}", 0.83, 0.1, 22, "mono", "#1A1A1A", { weight: 700, align: "right", letterSpacing: 3 }),
  ],
  text: { area: area(120, 760, 1600, 110, SF_W, SF_H), fontSize: 80, minFontSize: 30, maxLines: 1, uppercase: true, effect: { stroke: { color: "#1A1A1A", width: 6 } } },
  defaults: { text: "blink and you'll miss it", font: "comic", align: "center" },
  tags: ["speed", "lightning", "fast", "action", "comic", "landscape", "orange"],
  card: { stage: "#2A1205", accent: "#FF6A00" },
  preview: { people: [1, 4, 2, 7] },
});

export const SUPERHERO = [webHero, darkVigilante, cosmicGuardian, speedForce];
