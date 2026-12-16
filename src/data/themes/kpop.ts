import type { Decoration, PhotoTemplate } from "../../types";
import { area, grid, label, row, stacked, theme } from "./builders";

// --- Idol Night: photocards under concert lights -----------------------------
const IN_W = 1200;
const IN_H = 1600;
const PINK = "#FF4FA3";
const idolSlots = grid({ W: IN_W, H: IN_H, left: 90, top: 210, w: 480, h: 600, gapX: 60, gapY: 36 });
const lightstick = (x: number, rot: number): Decoration[] => [
  { kind: "rect", x, y: 0.94, w: 16, h: 120, color: "#F2F0F7", radius: 8, rotate: rot },
  { kind: "dot", x: x + Math.sin((rot * Math.PI) / 180) * 0.052, y: 0.94 - Math.cos((rot * Math.PI) / 180) * 0.042, size: 26, color: "#FFE6F4", glow: 34 },
];
export const idolNight: PhotoTemplate = theme({
  id: "idol-night",
  name: "Idol Night",
  category: "kpop",
  description: "Four photocards under pink stage lights. Flash on, bias mode.",
  width: IN_W,
  height: IN_H,
  background: { type: "radial", x: 0.5, y: 0, radius: 1, stops: [[0, "#FF4FA3"], [0.42, "#6A1B9A"], [1, "#160A28"]] },
  backgroundColor: "#3A1260",
  ink: "#FFFFFF",
  slots: idolSlots,
  photo: { radius: 32, border: { width: 8, color: "#FFFFFF" }, glow: { color: PINK, blur: 30 } },
  decorations: [
    { kind: "pattern", pattern: "rays", color: "#FFC2E2", spacing: 6, opacity: 0.12, layer: "back", area: { x: 0, y: -0.25, width: 1, height: 0.55 } },
    { kind: "pattern", pattern: "stars", color: "#FFFFFF", spacing: 50, size: 1.8, opacity: 0.6, layer: "back" },
    label("IDOL NIGHT", 0.5, 0.068, 84, "bold", "#FFFFFF", { letterSpacing: 6, effect: { glow: { color: PINK, blur: 26 } } }),
    label("LIVE · {date}", 0.5, 0.11, 18, "mono", "#FFD6EC", { weight: 700, letterSpacing: 8 }),
    ...idolSlots.flatMap((s, i): Decoration[] => [
      { kind: "rect", x: s.x + 0.075, y: s.y + s.height - 0.03, w: 120, h: 34, color: "#FFFFFF", radius: 17 },
      label(`NO.0${i + 1}`, s.x + 0.075, s.y + s.height - 0.03, 16, "mono", "#6A1B9A", { weight: 700, letterSpacing: 2 }),
    ]),
    { kind: "heart", x: 0.48, y: 0.135, size: 30, color: "#FFFFFF", rotate: -12 },
    { kind: "sparkle", x: 0.05, y: 0.33, size: 40, color: "#FFFFFF" },
    { kind: "sparkle", x: 0.95, y: 0.6, size: 46, color: "#FFFFFF" },
    { kind: "star", x: 0.93, y: 0.14, size: 34, color: "#FFD6EC", points: 4, rotate: 18 },
    ...lightstick(0.06, -18),
    ...lightstick(0.94, 18),
  ],
  text: { area: area(150, 1468, 900, 100, IN_W, IN_H), fontSize: 64, minFontSize: 26, maxLines: 1, effect: { glow: { color: PINK, blur: 18 } } },
  defaults: { text: "my bias era", font: "jakarta", align: "center" },
  tags: ["kpop", "idol", "concert", "photocard", "stage", "pink", "fan", "bias"],
  badge: "popular",
  card: { stage: "#2B0F45", accent: PINK },
  preview: { people: [5, 0, 6, 3] },
});

// --- Backstage Pass: a lanyard all-access pass ---------------------------------
const BP_W = 1000;
const BP_H = 1600;
const MAGENTA = "#FF2E88";
const BP_DARK = "#1C1724";
const barcode: Decoration[] = Array.from({ length: 34 }, (_, i) => ({
  kind: "rect" as const,
  x: (160 + i * 20 + ((i * 7) % 5)) / BP_W,
  y: 1432 / BP_H,
  w: [4, 8, 3, 6, 10, 4][i % 6],
  h: 90,
  color: BP_DARK,
}));
export const backstagePass: PhotoTemplate = theme({
  id: "backstage-pass",
  name: "Backstage Pass",
  category: "kpop",
  description: "An all-access lanyard pass with your four photos and a VIP stamp.",
  width: BP_W,
  height: BP_H,
  background: BP_DARK,
  backgroundColor: BP_DARK,
  ink: BP_DARK,
  slots: grid({ W: BP_W, H: BP_H, left: 115, top: 450, w: 370, h: 300, gapX: 30, gapY: 30 }),
  photo: { radius: 14 },
  decorations: [
    { kind: "pattern", pattern: "checker", color: "#241E2F", spacing: 40, layer: "back" },
    { kind: "rect", x: 0.5, y: 0.03, w: 170, h: 120, color: MAGENTA, layer: "back" },
    label("SNAP · SNAP · SNAP", 0.5, 0.03, 13, "mono", "#FFFFFF", { weight: 700, letterSpacing: 2, layer: "back" }),
    { kind: "rect", x: 0.5, y: 0.084, w: 120, h: 60, color: "#B8B4C2", radius: 10, layer: "back" },
    { kind: "rect", x: 0.5, y: 0.53, w: 880, h: 1430, color: "#FFFFFF", radius: 44, layer: "back" },
    { kind: "rect", x: 0.5, y: 0.125, w: 150, h: 26, color: BP_DARK, radius: 13, layer: "back" },
    { kind: "rect", x: 0.5, y: 0.2, w: 880, h: 130, color: MAGENTA, layer: "back" },
    label("ALL ACCESS", 0.5, 0.2, 70, "bold", "#FFFFFF", { letterSpacing: 4 }),
    label("BACKSTAGE PASS", 0.5, 0.257, 18, "mono", BP_DARK, { weight: 700, letterSpacing: 10 }),
    label("NAME", 0.115, 0.71, 14, "mono", "#8A8496", { weight: 700, align: "left", letterSpacing: 4 }),
    label("ACCESS: ALL AREAS", 0.115, 0.82, 16, "mono", BP_DARK, { weight: 700, align: "left", letterSpacing: 2 }),
    label("{date}", 0.885, 0.82, 16, "mono", BP_DARK, { weight: 700, align: "right", letterSpacing: 2 }),
    { kind: "line", x1: 0.115, y1: 0.795, x2: 0.885, y2: 0.795, width: 2, color: "#E3DEEA" },
    ...barcode,
    { kind: "rect", x: 0.79, y: 0.71, w: 210, h: 84, color: "rgba(0,0,0,0)", radius: 10, rotate: -12, stroke: { color: "#E8264A", width: 5 }, opacity: 0.85 },
    label("VIP", 0.79, 0.71, 52, "bold", "#E8264A", { rotate: -12, letterSpacing: 6, opacity: 0.85 }),
    { kind: "star", x: 0.905, y: 0.255, size: 34, color: "#FFD23F", points: 5, rotate: 12 },
  ],
  text: { area: area(115, 1160, 520, 80, BP_W, BP_H), fontSize: 56, minFontSize: 22, maxLines: 1 },
  defaults: { text: "superstar", font: "bold", align: "left" },
  tags: ["kpop", "backstage", "pass", "vip", "lanyard", "concert", "access", "ticket"],
  badge: "new",
  card: { stage: "#2A2233", accent: MAGENTA },
  preview: { people: [6, 5, 1, 0] },
});

// --- Fan Club: a lilac member strip with stickers ------------------------------
const FC_W = 600;
const FC_H = 1800;
const LILAC_DEEP = "#5B3FC4";
const fanSlots = stacked({ W: FC_W, H: FC_H, left: 66, top: 186, w: 468, h: 330, gap: 36 });
export const fanClub: PhotoTemplate = theme({
  id: "fan-club",
  name: "Fan Club",
  category: "kpop",
  description: "Official member strip. Checkerboard, heart stickers, lots of love.",
  width: FC_W,
  height: FC_H,
  background: "#E9DDFF",
  backgroundColor: "#E9DDFF",
  ink: LILAC_DEEP,
  slots: fanSlots,
  photo: { radius: 28, border: { width: 10, color: "#FFFFFF" }, shadow: true },
  decorations: [
    { kind: "pattern", pattern: "checker", color: "#FFFFFF", spacing: 20, opacity: 0.75, layer: "back", area: { x: 0, y: 0, width: 1, height: 0.09 } },
    { kind: "pattern", pattern: "checker", color: "#FFFFFF", spacing: 20, opacity: 0.75, layer: "back", area: { x: 0, y: 0.955, width: 1, height: 0.045 } },
    label("FAN CLUB", 0.5, 0.048, 58, "bold", "#FFFFFF", { letterSpacing: 3, effect: { stroke: { color: "#8C6CF0", width: 7 }, shadow: { color: LILAC_DEEP, x: 4, y: 4 } } }),
    label("MEMBER NO. 0001", 0.5, 0.094, 14, "mono", LILAC_DEEP, { weight: 700, letterSpacing: 6 }),
    ...fanSlots.flatMap((s, i): Decoration[] =>
      i % 2 === 0
        ? [{ kind: "heart", x: s.x + s.width - 0.02, y: s.y + 0.008, size: 46, color: "#FF7AB6", rotate: 14 }]
        : [{ kind: "star", x: s.x + 0.02, y: s.y + 0.01, size: 50, color: "#FFD23F", rotate: -10, stroke: "#FFFFFF" }],
    ),
    { kind: "heart", x: 0.08, y: 0.52, size: 22, color: "#8C6CF0", rotate: -16 },
    label("bias", 0.86, 0.905, 34, "caveat", "#FF4F9A", { weight: 600, rotate: -10 }),
  ],
  text: { area: area(70, 1650, 460, 84, FC_W, FC_H), fontSize: 60, minFontSize: 24, maxLines: 1 },
  defaults: { text: "forever a fan", font: "caveat", align: "center" },
  tags: ["kpop", "fan", "club", "member", "lilac", "cute", "strip", "hearts"],
  card: { stage: "#F3EDFF", accent: "#8C6CF0" },
  preview: { people: [0, 6, 5, 9] },
});

// --- Concert Memories: a wide ticket with a tear-off stub -----------------------
const CM_W = 2000;
const CM_H = 800;
const stubBars: Decoration[] = Array.from({ length: 26 }, (_, i) => ({
  kind: "rect" as const,
  x: (1610 + i * 12) / CM_W,
  y: 700 / CM_H,
  w: [3, 6, 2, 5, 8][i % 5],
  h: 70,
  color: "#FFFFFF",
  opacity: 0.85,
}));
export const concertMemories: PhotoTemplate = theme({
  id: "concert-memories",
  name: "Concert Memories",
  category: "kpop",
  description: "A wide concert ticket: four photos, confetti, and a tear-off stub.",
  width: CM_W,
  height: CM_H,
  background: { type: "linear", angle: 90, stops: [[0, "#1B1464"], [0.55, "#5B2A86"], [1, "#B5338A"]] },
  backgroundColor: "#3D1F75",
  ink: "#FFFFFF",
  slots: row({ W: CM_W, H: CM_H, left: 70, top: 220, w: 330, h: 440, gap: 30 }),
  photo: { radius: 16, border: { width: 4, color: "#FFFFFF" } },
  decorations: [
    { kind: "pattern", pattern: "confetti", color: "#FFFFFF", colors: ["#FFD23F", "#FF7AB6", "#5CF2FF", "#FFFFFF"], spacing: 64, size: 14, opacity: 0.7, layer: "back" },
    { kind: "line", x1: 0.775, y1: 0.03, x2: 0.775, y2: 0.97, width: 4, color: "#FFFFFF", dash: [4, 14], opacity: 0.7 },
    label("CONCERT MEMORIES", 0.035, 0.15, 66, "bold", "#FFFFFF", { align: "left", letterSpacing: 3, effect: { glow: { color: "#FF7AB6", blur: 18 } } }),
    label("ADMIT ONE", 0.888, 0.15, 48, "bold", "#FFFFFF", { letterSpacing: 2 }),
    label("ROW A · SEAT 12", 0.888, 0.27, 22, "mono", "#FFD6EC", { weight: 700, letterSpacing: 3 }),
    label("{date}", 0.888, 0.33, 22, "mono", "#FFD6EC", { weight: 700, letterSpacing: 3 }),
    ...stubBars,
  ],
  text: { area: area(1575, 400, 370, 180, CM_W, CM_H), fontSize: 54, minFontSize: 20, maxLines: 2, effect: { glow: { color: "#FF7AB6", blur: 14 } } },
  defaults: { text: "best night of my life", font: "bold", align: "center" },
  tags: ["kpop", "concert", "ticket", "stub", "confetti", "landscape", "music", "live"],
  card: { stage: "#1E1550", accent: "#B5338A" },
  preview: { people: [9, 2, 6, 4] },
});

export const KPOP = [idolNight, backstagePass, fanClub, concertMemories];
