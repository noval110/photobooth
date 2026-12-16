import type { Decoration, PhotoTemplate } from "../../types";
import { archClip, area, grid, label, poly, slot, stacked, theme } from "./builders";

// --- Noir Film: letterboxed scenes, title card, film scratches -----------------
const NF_W = 1200;
const NF_H = 2150;
const nfSlots = [0, 1, 2, 3].map((i) => slot(60, 270 + i * 450, 1080, 420, NF_W, NF_H));
export const noirFilm: PhotoTemplate = theme({
  id: "noir-film",
  name: "Noir Film",
  category: "cinematic",
  description: "Four letterboxed scenes, a title card and scratchy black & white film.",
  width: NF_W,
  height: NF_H,
  background: "#0B0B0B",
  backgroundColor: "#0B0B0B",
  ink: "#F2F0EA",
  slots: nfSlots,
  photo: { radius: 0 },
  decorations: [
    label("NOIR", 0.5, 0.055, 124, "serif", "#F2F0EA", { letterSpacing: 26 }),
    label("A ANGELICASTUDIO PICTURE", 0.5, 0.098, 16, "mono", "#F2F0EA", { letterSpacing: 10, opacity: 0.6 }),
    ...nfSlots.map((s, i): Decoration =>
      label(`SCENE ${i + 1}  ·  TAKE 1`, 0.05, s.y - 0.0075, 14, "mono", "#F2F0EA", { align: "left", letterSpacing: 4, opacity: 0.5 }),
    ),
    ...nfSlots.map((s): Decoration => ({ kind: "dot", x: 0.948, y: s.y - 0.0075, size: 5, color: "#E8264A" })),
    { kind: "pattern", pattern: "scratches", color: "#FFFFFF", spacing: 110, size: 1.2, opacity: 0.1 },
    { kind: "pattern", pattern: "grain", color: "#000000", spacing: 7, size: 1.4, opacity: 0.14 },
  ],
  text: { area: area(100, 2048, 1000, 82, NF_W, NF_H), fontSize: 52, minFontSize: 22, maxLines: 1 },
  defaults: { text: "the end.", font: "serif", align: "center" },
  tags: ["noir", "film", "black", "white", "cinema", "movie", "detective", "classic"],
  badge: "popular",
  card: { stage: "#1A1A1A", accent: "#F2F0EA" },
  preview: { filter: "grayscale", people: [8, 7, 3, 2] },
});

// --- Midnight: crescent moon over a city skyline -------------------------------
const MN_W = 600;
const MN_H = 1800;
const MOON = "#F5F1DC";
const skyline: [number, number][] = [
  [0, 1800], [0, 1730], [40, 1730], [40, 1690], [90, 1690], [90, 1750], [130, 1750], [130, 1680], [170, 1680], [170, 1720],
  [220, 1720], [220, 1660], [270, 1660], [270, 1735], [320, 1735], [320, 1700], [360, 1700], [360, 1650], [400, 1650],
  [400, 1720], [450, 1720], [450, 1685], [500, 1685], [500, 1740], [540, 1740], [540, 1700], [600, 1700], [600, 1800],
];
const windows: Decoration[] = [
  [0.4, 0.94], [0.62, 0.93], [0.64, 0.955], [0.7, 0.95], [0.25, 0.955], [0.86, 0.96], [0.08, 0.97],
].map(([x, y]) => ({ kind: "rect", x, y, w: 8, h: 10, color: "#FFD98A", opacity: 0.85 }));
export const midnight: PhotoTemplate = theme({
  id: "midnight",
  name: "Midnight",
  category: "cinematic",
  description: "A crescent moon over a sleeping city. Silver frames, quiet stars.",
  width: MN_W,
  height: MN_H,
  background: { type: "linear", angle: 180, stops: [[0, "#070B1F"], [0.7, "#1B2A5C"], [1, "#2E3F7F"]] },
  backgroundColor: "#121B40",
  ink: MOON,
  slots: stacked({ W: MN_W, H: MN_H, left: 60, top: 176, w: 480, h: 316, gap: 34 }),
  photo: { radius: 6, border: { width: 2, color: "#C9D2F0" } },
  decorations: [
    { kind: "pattern", pattern: "stars", color: "#FFFFFF", spacing: 36, size: 1.4, opacity: 0.8, layer: "back" },
    { kind: "moon", x: 0.83, y: 0.055, size: 78, color: MOON, glow: MOON },
    { kind: "polygon", points: poly(skyline, MN_W, MN_H), color: "#060918" },
    ...windows,
    label("midnight", 0.1, 0.05, 64, "serif", MOON, { align: "left", letterSpacing: 1 }),
    label("00:00", 0.1, 0.085, 16, "mono", "#9FB0E6", { align: "left", letterSpacing: 6 }),
    { kind: "sparkle", x: 0.92, y: 0.37, size: 22, color: MOON },
    { kind: "sparkle", x: 0.07, y: 0.62, size: 18, color: MOON },
  ],
  text: { area: area(60, 1560, 480, 80, MN_W, MN_H), fontSize: 50, minFontSize: 20, maxLines: 1 },
  defaults: { text: "city of stars", font: "serif", align: "center" },
  tags: ["midnight", "night", "moon", "city", "stars", "blue", "dark", "skyline"],
  card: { stage: "#141B3D", accent: MOON },
  preview: { people: [7, 5, 8, 1] },
});

// --- Gothic Edition: pointed arches, roses and thorns in burgundy & gold ------
const GE_W = 1200;
const GE_H = 1600;
const ANTIQUE = "#B08D57";
const gArch = archClip(460, 560, true);
const roses: Decoration[] = (
  [
    [0.06, 0.16, 70, 10],
    [0.95, 0.5, 64, -20],
    [0.05, 0.88, 76, 30],
    [0.94, 0.91, 58, 0],
  ] as const
).flatMap(([x, y, size, rotate]): Decoration[] => [
  { kind: "squiggle", x: x - 0.06, y: y + 0.03, w: 150, amp: 8, waves: 1.5, color: "#3D5A3A", width: 5, rotate: rotate + 30 },
  { kind: "flower", x, y, size, color: "#8E1B2C", center: "#4A0D18", rotate },
]);
export const gothicEdition: PhotoTemplate = theme({
  id: "gothic-edition",
  name: "Gothic Edition",
  category: "cinematic",
  description: "Cathedral arches, deep burgundy and antique gold. Dramatic, darling.",
  width: GE_W,
  height: GE_H,
  background: { type: "radial", x: 0.5, y: 0.35, radius: 0.8, stops: [[0, "#3A0F1A"], [1, "#0F0507"]] },
  backgroundColor: "#24090F",
  ink: ANTIQUE,
  slots: [
    slot(110, 270, 460, 560, GE_W, GE_H, { clip: gArch }),
    slot(630, 270, 460, 560, GE_W, GE_H, { clip: gArch }),
    slot(110, 880, 460, 560, GE_W, GE_H, { clip: gArch }),
    slot(630, 880, 460, 560, GE_W, GE_H, { clip: gArch }),
  ],
  photo: { radius: 0, border: { width: 5, color: ANTIQUE } },
  decorations: [
    { kind: "rect", x: 0.5, y: 0.5, w: 1140, h: 1540, color: "rgba(0,0,0,0)", stroke: { color: ANTIQUE, width: 2 }, layer: "back", opacity: 0.8 },
    label("Gothic Edition", 0.5, 0.075, 84, "serif", ANTIQUE, { letterSpacing: 3, effect: { gradient: ["#E9D3A3", "#B08D57", "#6E5226"] } }),
    label("VOL. XIII", 0.5, 0.12, 16, "mono", ANTIQUE, { letterSpacing: 10, opacity: 0.75 }),
    { kind: "star", x: 0.5, y: 0.53, size: 34, color: ANTIQUE, points: 4 },
    ...roses,
  ],
  text: { area: area(150, 1466, 900, 90, GE_W, GE_H), fontSize: 60, minFontSize: 24, maxLines: 1, effect: { gradient: ["#E9D3A3", "#B08D57"] } },
  defaults: { text: "forever yours", font: "serif", align: "center" },
  tags: ["gothic", "dark", "rose", "burgundy", "gold", "arch", "dramatic", "vampire"],
  card: { stage: "#2A0C14", accent: ANTIQUE },
  preview: { people: [8, 5, 7, 3] },
});

// --- Black Cinema: a "tonight only" movie poster, your caption is the title ----
const BC_W = 1200;
const BC_H = 1800;
const BC_GOLD = "#D4AF37";
export const blackCinema: PhotoTemplate = theme({
  id: "black-cinema",
  name: "Black Cinema",
  category: "cinematic",
  description: "A premiere-night movie poster. Five stars, your caption is the title.",
  width: BC_W,
  height: BC_H,
  background: { type: "linear", angle: 180, stops: [[0, "#0E0E10"], [1, "#1A1712"]] },
  backgroundColor: "#121112",
  ink: BC_GOLD,
  slots: grid({ W: BC_W, H: BC_H, left: 110, top: 300, w: 470, h: 370, gapX: 40, gapY: 40 }),
  photo: { radius: 0, border: { width: 2, color: BC_GOLD } },
  decorations: [
    label("TONIGHT ONLY", 0.5, 0.06, 92, "serif", "#FFFFFF", { letterSpacing: 10 }),
    ...[0, 1, 2, 3, 4].map((i): Decoration => ({ kind: "star", x: 0.4 + i * 0.05, y: 0.115, size: 36, color: BC_GOLD })),
    label("“an unforgettable night”  —  everyone who was there", 0.5, 0.148, 22, "serif", "#FFFFFF", { opacity: 0.7 }),
    label("IN THEATERS {date}", 0.5, 0.79, 20, "mono", BC_GOLD, { weight: 700, letterSpacing: 8 }),
    label("STARRING YOU AND YOUR FAVOURITE PEOPLE  ·  DIRECTED BY THE TIMER", 0.5, 0.88, 14, "mono", "#FFFFFF", { letterSpacing: 2, opacity: 0.55 }),
    label("MUSIC BY YOUR LAUGHS  ·  PRODUCED BY ANGELICASTUDIO  ·  NO UPLOADS WERE HARMED", 0.5, 0.9, 14, "mono", "#FFFFFF", { letterSpacing: 2, opacity: 0.55 }),
    { kind: "line", x1: 0.15, y1: 0.86, x2: 0.85, y2: 0.86, width: 1.5, color: BC_GOLD, opacity: 0.6 },
    { kind: "pattern", pattern: "grain", color: "#000000", spacing: 8, size: 1.4, opacity: 0.12 },
  ],
  text: {
    area: area(110, 1150, 980, 220, BC_W, BC_H),
    fontSize: 120,
    minFontSize: 40,
    maxLines: 2,
    uppercase: true,
    effect: { gradient: ["#F7E7A1", "#D4AF37", "#8C6D1F"] },
  },
  defaults: { text: "the night we met", font: "serif", align: "center" },
  tags: ["movie", "poster", "cinema", "premiere", "gold", "black", "film", "hollywood"],
  card: { stage: "#141416", accent: BC_GOLD },
  preview: { people: [7, 8, 2, 5] },
});

export const CINEMATIC = [noirFilm, midnight, gothicEdition, blackCinema];
