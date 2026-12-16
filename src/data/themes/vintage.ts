import type { Decoration, PhotoSlot, PhotoTemplate } from "../../types";
import { area, grid, label, px, slot, stacked, theme } from "./builders";

// --- Film Memories: 35mm negative, sprockets, orange date stamps ---------------
const FM_W = 600;
const FM_H = 1800;
const filmSlots = stacked({ W: FM_W, H: FM_H, left: 92, top: 80, w: 416, h: 312, gap: 76 });
const filmDecor: Decoration[] = filmSlots.flatMap((s, i): Decoration[] => {
  const bottom = (s.y + s.height) * FM_H;
  return [
    label(`${12 + i}`, px(100, FM_W), px(bottom + 26, FM_H), 15, "mono", "#F2A33A", { weight: 700, align: "left", letterSpacing: 1 }),
    label(`${12 + i}A`, px(500, FM_W), px(bottom + 26, FM_H), 15, "mono", "#F2A33A", { weight: 700, align: "right", letterSpacing: 1 }),
    label("{stamp}", px(492, FM_W), px(bottom - 22, FM_H), 22, "mono", "#FF9A4D", {
      weight: 700,
      align: "right",
      letterSpacing: 2,
      effect: { glow: { color: "#FF6A00", blur: 8 } },
    }),
  ];
});
export const filmMemories: PhotoTemplate = theme({
  id: "film-roll",
  name: "Film Memories",
  category: "vintage",
  description: "A strip of 35mm film: sprocket holes, frame numbers, date stamps.",
  width: FM_W,
  height: FM_H,
  background: "#1E1B17",
  backgroundColor: "#1E1B17",
  ink: "#F2A33A",
  slots: filmSlots,
  photo: { radius: 3 },
  decorations: [
    { kind: "sprockets", x: 0.045, y1: 0.012, y2: 0.988, count: 25, w: 22, h: 34, color: "#F4EEE2", radius: 5, layer: "back" },
    { kind: "sprockets", x: 0.955, y1: 0.012, y2: 0.988, count: 25, w: 22, h: 34, color: "#F4EEE2", radius: 5, layer: "back" },
    label("SNAP 400  ·  12  ·  13  ·  14  ·  15", 0.112, 0.45, 14, "mono", "#F2A33A", { weight: 700, letterSpacing: 5, opacity: 0.8, rotate: -90, layer: "back" }),
    label("SAFETY FILM  ·  ANGELICASTUDIO", 0.888, 0.55, 14, "mono", "#F2A33A", { weight: 700, letterSpacing: 5, opacity: 0.8, rotate: 90, layer: "back" }),
    ...filmDecor,
    { kind: "pattern", pattern: "grain", color: "#000000", spacing: 7, size: 1.4, opacity: 0.12 },
    label("{date}", 0.5, 0.972, 14, "mono", "#F4EEE2", { letterSpacing: 4, opacity: 0.5 }),
  ],
  text: { area: area(92, 1592, 416, 92, FM_W, FM_H), fontSize: 44, minFontSize: 18, maxLines: 2 },
  defaults: { text: "roll no. 01", font: "mono", align: "center" },
  tags: ["film", "35mm", "analog", "negative", "vintage", "retro", "camera", "grain"],
  badge: "popular",
  card: { stage: "#3A2E22", accent: "#F2A33A" },
  preview: { people: [0, 2, 3, 7] },
});

// --- Retro 90s: Memphis squiggles, hard offset shadows --------------------------
const R9_W = 1200;
const R9_H = 1500;
const R9_INK = "#1B1B3A";
export const retro90s: PhotoTemplate = theme({
  id: "retro-90s",
  name: "Retro 90s",
  category: "vintage",
  description: "Memphis squiggles, confetti triangles and chunky offset shadows. Rad.",
  width: R9_W,
  height: R9_H,
  background: "#FFF6E5",
  backgroundColor: "#FFF6E5",
  ink: R9_INK,
  slots: grid({ W: R9_W, H: R9_H, left: 100, top: 270, w: 470, h: 410, gapX: 50, gapY: 60 }),
  photo: { radius: 0, border: { width: 6, color: R9_INK }, offsetShadow: { x: 18, y: 18, color: "#2EC4B6" } },
  decorations: [
    { kind: "pattern", pattern: "halftone", color: R9_INK, spacing: 22, size: 3.5, opacity: 0.85, layer: "back", area: { x: 0.78, y: 0.02, width: 0.2, height: 0.12 } },
    { kind: "pattern", pattern: "stripes", color: "#FF6B9D", spacing: 26, size: 8, opacity: 0.9, layer: "back", area: { x: 0.02, y: 0.86, width: 0.22, height: 0.12 } },
    { kind: "squiggle", x: 0.03, y: 0.07, w: 220, amp: 14, waves: 3, color: "#2EC4B6", width: 9, rotate: -8 },
    { kind: "squiggle", x: 0.73, y: 0.925, w: 240, amp: 14, waves: 3.5, color: "#FF6B9D", width: 9, rotate: 6 },
    { kind: "polygon", points: [[0.9, 0.36], [0.97, 0.41], [0.89, 0.43]], color: "#FFD23F", stroke: { color: R9_INK, width: 3 } },
    { kind: "polygon", points: [[0.03, 0.5], [0.08, 0.47], [0.075, 0.53]], color: "#FF6B9D", stroke: { color: R9_INK, width: 3 } },
    { kind: "dot", x: 0.5, y: 0.5, size: 16, color: "#FFD23F" },
    label("RAD 90s", 0.5, 0.09, 104, "bold", "#FF6B9D", { letterSpacing: 4, rotate: -3, effect: { stroke: { color: R9_INK, width: 7 }, shadow: { color: R9_INK, x: 7, y: 7 } } }),
    label("{date}", 0.5, 0.965, 16, "mono", R9_INK, { letterSpacing: 6, opacity: 0.6 }),
  ],
  text: { area: area(150, 1215, 900, 110, R9_W, R9_H), fontSize: 70, minFontSize: 26, maxLines: 1, uppercase: true },
  defaults: { text: "totally awesome", font: "bold", align: "center" },
  tags: ["90s", "memphis", "retro", "squiggle", "colorful", "pattern", "rad"],
  card: { stage: "#FFE9C7", accent: "#2EC4B6" },
  preview: { people: [1, 9, 4, 2] },
});

// --- Old Memories: an aged album page with photo corners -----------------------
const OM_W = 1200;
const OM_H = 1500;
const omSlots = grid({ W: OM_W, H: OM_H, left: 130, top: 250, w: 440, h: 420, gapX: 60, gapY: 90 });
const corner = (x: number, y: number, sx: 1 | -1, sy: 1 | -1): Decoration => {
  const s = 54;
  return {
    kind: "polygon",
    points: [
      [px(x, OM_W), px(y, OM_H)],
      [px(x + sx * s, OM_W), px(y, OM_H)],
      [px(x, OM_W), px(y + sy * s, OM_H)],
    ],
    color: "#2B231B",
  };
};
const omCorners = omSlots.flatMap((s) => {
  const pad = 22;
  const x0 = s.x * OM_W - pad;
  const y0 = s.y * OM_H - pad;
  const x1 = (s.x + s.width) * OM_W + pad;
  const y1 = (s.y + s.height) * OM_H + pad;
  return [corner(x0, y0, 1, 1), corner(x1, y0, -1, 1), corner(x0, y1, 1, -1), corner(x1, y1, -1, -1)];
});
export const oldMemories: PhotoTemplate = theme({
  id: "old-memories",
  name: "Old Memories",
  category: "vintage",
  description: "An aged album page: cream mounts, black photo corners, soft grain.",
  width: OM_W,
  height: OM_H,
  background: { type: "radial", x: 0.5, y: 0.45, radius: 0.8, stops: [[0, "#EFE4CD"], [1, "#D7C6A3"]] },
  backgroundColor: "#E7DBC3",
  ink: "#4A3B2A",
  slots: omSlots,
  photo: { radius: 2 },
  frame: { padding: 22, bottomPadding: 22, color: "#F7F0E1", radius: 2, shadow: true },
  decorations: [
    { kind: "dot", x: 0.86, y: 0.12, size: 70, color: "#B89B6A", opacity: 0.14, layer: "back" },
    { kind: "dot", x: 0.12, y: 0.9, size: 90, color: "#B89B6A", opacity: 0.12, layer: "back" },
    ...omCorners,
    label("Old Memories", 0.5, 0.085, 76, "serif", "#4A3B2A", { letterSpacing: 2 }),
    label("a little album of us", 0.5, 0.135, 36, "caveat", "#7A5C3A", { weight: 600 }),
    { kind: "pattern", pattern: "grain", color: "#000000", spacing: 6, size: 1.4, opacity: 0.16 },
    label("{date}", 0.5, 0.965, 16, "mono", "#4A3B2A", { letterSpacing: 6, opacity: 0.55 }),
  ],
  text: { area: area(150, 1238, 900, 100, OM_W, OM_H), fontSize: 64, minFontSize: 26, maxLines: 1 },
  defaults: { text: "remember this day", font: "caveat", align: "center" },
  tags: ["vintage", "album", "sepia", "old", "nostalgia", "scrapbook", "memories"],
  card: { stage: "#D9C9A8", accent: "#7A5C3A" },
  preview: { filter: "vintage", people: [8, 2, 7, 3] },
});

// --- Classic Polaroid: scattered instant prints taped to graph paper ------------
const POL_W = 1200;
const POL_H = 1500;
const polaroidSlots: PhotoSlot[] = [
  slot(96, 100, 456, 456, POL_W, POL_H, { rotate: -4 }),
  slot(648, 88, 456, 456, POL_W, POL_H, { rotate: 3 }),
  slot(100, 700, 456, 456, POL_W, POL_H, { rotate: 2.5 }),
  slot(644, 692, 456, 456, POL_W, POL_H, { rotate: -3 }),
];
export const classicPolaroid: PhotoTemplate = theme({
  id: "polaroid-grid",
  name: "Classic Polaroid",
  category: "vintage",
  description: "Four instant prints, slightly askew, taped to graph paper.",
  width: POL_W,
  height: POL_H,
  background: "#F1ECE4",
  backgroundColor: "#F1ECE4",
  slots: polaroidSlots,
  photo: { radius: 0 },
  frame: { padding: 24, bottomPadding: 76, color: "#FFFFFF", radius: 4, shadow: true },
  decorations: [
    { kind: "pattern", pattern: "grid", color: "#594A83", spacing: 40, opacity: 0.07, layer: "back" },
    { kind: "rect", x: 0.27, y: 0.058, w: 150, h: 40, color: "#F3E3A3", rotate: -8, opacity: 0.85 },
    { kind: "rect", x: 0.73, y: 0.05, w: 150, h: 40, color: "#C9BCEB", rotate: 6, opacity: 0.85 },
    { kind: "rect", x: 0.27, y: 0.457, w: 150, h: 40, color: "#F7C4D0", rotate: 4, opacity: 0.85 },
    { kind: "rect", x: 0.73, y: 0.452, w: 150, h: 40, color: "#BFE3D8", rotate: -6, opacity: 0.85 },
    { kind: "sparkle", x: 0.5, y: 0.43, size: 34, color: "#8875C7" },
    { kind: "star", x: 0.955, y: 0.82, size: 34, color: "#F3B8C6", rotate: 12 },
    label("ANGELICASTUDIO  —  {date}", 0.5, 0.952, 20, "mono", "auto", { letterSpacing: 3, opacity: 0.5 }),
  ],
  text: { area: area(96, 1240, 1008, 112, POL_W, POL_H), fontSize: 84, minFontSize: 34, maxLines: 1 },
  defaults: { text: "us, today", font: "caveat", align: "center" },
  tags: ["polaroid", "instant", "vintage", "tape", "grid", "classic", "collage"],
  card: { stage: "#EFE7DA", accent: "#594A83" },
  preview: { people: [6, 0, 9, 3] },
});

export const VINTAGE = [filmMemories, retro90s, oldMemories, classicPolaroid];
