import type { Decoration, PhotoTemplate } from "../../types";
import { area, chamferClip, grid, label, stacked, theme } from "./builders";

// --- Chrome Dreams: liquid metal, iridescent pink/purple ----------------------
const CD_W = 600;
const CD_H = 1800;
const CHROME = ["#FFFFFF", "#9095AB", "#ECEDF3", "#3F4356", "#A9ADBF"];
export const chromeDreams: PhotoTemplate = theme({
  id: "chrome-dreams",
  name: "Chrome Dreams",
  category: "y2k",
  description: "Liquid-chrome lettering, iridescent sheen and glossy star stickers.",
  width: CD_W,
  height: CD_H,
  background: { type: "linear", angle: 160, stops: [[0, "#F4F4F7"], [0.22, "#C9CBD6"], [0.42, "#FFFFFF"], [0.68, "#DCC8F7"], [1, "#F7C6E4"]] },
  backgroundColor: "#E6E0F0",
  ink: "#5E3C99",
  slots: stacked({ W: CD_W, H: CD_H, left: 60, top: 206, w: 480, h: 330, gap: 32 }),
  photo: { radius: 36, border: { width: 7, color: "#FFFFFF" }, glow: { color: "#E89BFF", blur: 20 } },
  decorations: [
    { kind: "pattern", pattern: "stars", color: "#FFFFFF", spacing: 44, size: 2, opacity: 0.9, layer: "back" },
    label("CHROME", 0.5, 0.05, 78, "bold", "#FFFFFF", { letterSpacing: 4, effect: { gradient: CHROME, stroke: { color: "#4B4F63", width: 4 }, shadow: { color: "#B98BF4", x: 5, y: 6 } } }),
    label("dreams", 0.74, 0.094, 46, "caveat", "#B04DDB", { weight: 600, rotate: -6 }),
    { kind: "star", x: 0.1, y: 0.035, size: 54, color: "#FFFFFF", points: 4, stroke: "#B8B2C8" },
    { kind: "star", x: 0.93, y: 0.245, size: 48, color: "#FFFFFF", points: 4, stroke: "#C9A3F0", rotate: 15 },
    { kind: "star", x: 0.06, y: 0.48, size: 40, color: "#F7C6E4", points: 4, stroke: "#FFFFFF" },
    { kind: "star", x: 0.94, y: 0.7, size: 56, color: "#FFFFFF", points: 4, stroke: "#B8B2C8", rotate: -10 },
    { kind: "sparkle", x: 0.12, y: 0.905, size: 30, color: "#B04DDB" },
    { kind: "sparkle", x: 0.88, y: 0.905, size: 30, color: "#FFFFFF" },
  ],
  text: { area: area(70, 1652, 460, 86, CD_W, CD_H), fontSize: 50, minFontSize: 20, maxLines: 1, uppercase: true, effect: { gradient: ["#8D8FA3", "#2E2F3A"] } },
  defaults: { text: "it's giving 2002", font: "bold", align: "center" },
  tags: ["y2k", "chrome", "silver", "metallic", "iridescent", "pink", "purple", "2000s"],
  badge: "new",
  card: { stage: "#E9E6F2", accent: "#B04DDB" },
  preview: { people: [5, 0, 3, 6] },
});

// --- Pink Digital: digicam LCD interface on hot pink ---------------------------
const PD_W = 1200;
const PD_H = 1500;
const pdSlots = grid({ W: PD_W, H: PD_H, left: 110, top: 270, w: 460, h: 345, gapX: 60, gapY: 90 });
const lcd: Decoration[] = pdSlots.flatMap((s, i): Decoration[] => [
  { kind: "dot", x: s.x + 0.022, y: s.y + 0.022, size: 7, color: "#FF3B3B", glow: 8 },
  label("REC", s.x + 0.035, s.y + 0.022, 16, "mono", "#FFFFFF", { weight: 700, align: "left", letterSpacing: 2 }),
  { kind: "rect", x: s.x + s.width - 0.04, y: s.y + 0.022, w: 44, h: 20, color: "rgba(0,0,0,0)", radius: 3, stroke: { color: "#FFFFFF", width: 2.5 } },
  { kind: "rect", x: s.x + s.width - 0.044, y: s.y + 0.022, w: 28, h: 12, color: "#FFFFFF", radius: 1 },
  label(`00${i + 1}/004`, s.x + s.width - 0.02, s.y + s.height - 0.022, 16, "mono", "#FFFFFF", { weight: 700, align: "right", letterSpacing: 1 }),
  label("{stamp}", s.x + 0.02, s.y + s.height - 0.022, 18, "mono", "#FF9A4D", { weight: 700, align: "left", letterSpacing: 2, effect: { glow: { color: "#FF6A00", blur: 6 } } }),
]);
export const pinkDigital: PhotoTemplate = theme({
  id: "pink-digital",
  name: "Pink Digital",
  category: "y2k",
  description: "Your 2003 digicam: LCD overlays, REC dots and orange date stamps.",
  width: PD_W,
  height: PD_H,
  background: "#FF5FB0",
  backgroundColor: "#FF5FB0",
  ink: "#FFFFFF",
  slots: pdSlots,
  photo: { radius: 6 },
  frame: { padding: 22, bottomPadding: 22, color: "#1A1A1A", radius: 26, shadow: true },
  decorations: [
    { kind: "pattern", pattern: "grid", color: "#FFFFFF", spacing: 24, size: 1, opacity: 0.16, layer: "back" },
    label("pink.digital", 0.5, 0.078, 84, "bold", "#FFFFFF", { letterSpacing: 2, effect: { shadow: { color: "#B0156E", x: 6, y: 6 } } }),
    label("LOADING MEMORIES...", 0.5, 0.135, 16, "pixel", "#FFFFFF"),
    ...lcd,
    { kind: "rect", x: 0.5, y: 0.765, w: 620, h: 34, color: "rgba(0,0,0,0)", radius: 6, stroke: { color: "#FFFFFF", width: 4 } },
    { kind: "rect", x: 0.418, y: 0.765, w: 412, h: 20, color: "#FFFFFF", radius: 3 },
    label("72%", 0.79, 0.765, 18, "pixel", "#FFFFFF", { align: "left" }),
    { kind: "star", x: 0.07, y: 0.1, size: 44, color: "#FFFFFF", points: 4 },
    { kind: "heart", x: 0.93, y: 0.11, size: 40, color: "#FFFFFF", rotate: 12 },
    label("{date}", 0.5, 0.965, 16, "mono", "#FFFFFF", { letterSpacing: 6, opacity: 0.75 }),
  ],
  text: { area: area(110, 1200, 980, 110, PD_W, PD_H), fontSize: 44, minFontSize: 16, maxLines: 1, effect: { shadow: { color: "#B0156E", x: 4, y: 4 } } },
  defaults: { text: "say cheese.exe", font: "pixel", align: "center" },
  tags: ["y2k", "digicam", "camera", "pink", "lcd", "2000s", "digital", "rec"],
  card: { stage: "#FFD6EC", accent: "#FF5FB0" },
  preview: { people: [0, 5, 6, 1] },
});

// --- Retro Computer: desktop windows, title bars and a taskbar ------------------
const RC_W = 1200;
const RC_H = 1500;
const rcSlots = grid({ W: RC_W, H: RC_H, left: 100, top: 230, w: 470, h: 350, gapX: 60, gapY: 120 });
const GREY = "#C3C3C3";
const windowChrome = (x: number, y: number, w: number, h: number, title: string): Decoration[] => {
  // x/y/w/h are base px of the content area; the window extends around it.
  const cx = (x + w / 2) / RC_W;
  return [
    // Window body: 46px above the content (title bar), 14px below.
    { kind: "rect", x: cx, y: (y - 46 + (h + 60) / 2) / RC_H, w: w + 20, h: h + 60, color: GREY, stroke: { color: "#FFFFFF", width: 3 }, layer: "back" },
    { kind: "rect", x: cx, y: (y - 26) / RC_H, w: w, h: 34, color: "#000080", gradient: ["#000080", "#1084D0"], layer: "back" },
    label(title, (x + 12) / RC_W, (y - 26) / RC_H, 17, "mono", "#FFFFFF", { weight: 700, align: "left", layer: "back" }),
    ...[0, 1, 2].map((i): Decoration => ({
      kind: "rect",
      x: (x + w - 20 - i * 32) / RC_W,
      y: (y - 26) / RC_H,
      w: 26,
      h: 22,
      color: GREY,
      stroke: { color: "#4A4A4A", width: 1.5 },
      layer: "back",
    })),
    label("x", (x + w - 20) / RC_W, (y - 27) / RC_H, 16, "mono", "#111111", { weight: 700, layer: "back" }),
  ];
};
export const retroComputer: PhotoTemplate = theme({
  id: "retro-computer",
  name: "Retro Computer",
  category: "y2k",
  description: "Four photos open as windows on a teal desktop. Very dial-up.",
  width: RC_W,
  height: RC_H,
  background: "#3A8F8F",
  backgroundColor: "#3A8F8F",
  ink: "#111111",
  slots: rcSlots,
  photo: { radius: 0, border: { width: 2, color: "#4A4A4A" } },
  decorations: [
    ...rcSlots.flatMap((s, i) => windowChrome(s.x * RC_W, s.y * RC_H, s.width * RC_W, s.height * RC_H, `photo_0${i + 1}.jpg`)),
    // Notepad window holding the caption
    ...windowChrome(100, 1150, 1000, 150, "caption.txt"),
    { kind: "rect", x: 0.5, y: 1225 / RC_H, w: 1000, h: 150, color: "#FFFFFF", layer: "back" },
    // Taskbar
    { kind: "rect", x: 0.5, y: 1478 / RC_H, w: 1200, h: 44, color: GREY, stroke: { color: "#FFFFFF", width: 2 }, layer: "back" },
    { kind: "rect", x: 70 / RC_W, y: 1478 / RC_H, w: 110, h: 32, color: GREY, stroke: { color: "#4A4A4A", width: 2 }, layer: "back" },
    label("Start", 70 / RC_W, 1478 / RC_H, 16, "pixel", "#111111", { layer: "back" }),
    label("{date}", 1170 / RC_W, 1478 / RC_H, 16, "mono", "#111111", { weight: 700, align: "right", layer: "back" }),
    label("SNAP_OS 98", 0.5, 0.06, 40, "pixel", "#FFFFFF", { effect: { shadow: { color: "#1C4A4A", x: 4, y: 4 } } }),
  ],
  text: { area: area(120, 1162, 960, 126, RC_W, RC_H), fontSize: 50, minFontSize: 20, maxLines: 2 },
  defaults: { text: "hello world, it's us", font: "mono", align: "left" },
  tags: ["computer", "desktop", "windows", "90s", "pixel", "retro", "y2k", "teal"],
  card: { stage: "#2F7A7A", accent: "#000080" },
  preview: { people: [8, 3, 9, 1] },
});

// --- Cyber Pop: acid green + magenta, chamfered frames, glitch bars -------------
const CP_W = 600;
const CP_H = 1800;
const ACID = "#C6FF00";
const MAG = "#FF2BD6";
const cpSlots = stacked({ W: CP_W, H: CP_H, left: 60, top: 196, w: 480, h: 330, gap: 38 }).map((s, i) => ({
  ...s,
  clip: chamferClip(480, 330, 0.08),
  borderColor: i % 2 ? MAG : ACID,
}));
const glitch: Decoration[] = [
  [0.82, 0.21, 130, 10, MAG],
  [0.16, 0.39, 90, 8, ACID],
  [0.86, 0.6, 110, 12, "#5CF2FF"],
  [0.2, 0.8, 140, 8, MAG],
].map(([x, y, w, h, color]) => ({ kind: "rect", x: x as number, y: y as number, w: w as number, h: h as number, color: color as string, opacity: 0.85 }));
export const cyberPop: PhotoTemplate = theme({
  id: "cyber-pop",
  name: "Cyber Pop",
  category: "y2k",
  description: "Acid green on black, cut-corner frames, scanlines and glitches.",
  width: CP_W,
  height: CP_H,
  background: "#0A0A0F",
  backgroundColor: "#0A0A0F",
  ink: ACID,
  slots: cpSlots,
  photo: { radius: 0, border: { width: 4, color: ACID }, glow: { color: ACID, blur: 14 } },
  decorations: [
    { kind: "pattern", pattern: "grid", color: ACID, spacing: 30, size: 1, opacity: 0.08, layer: "back" },
    label("CYBER//POP", 0.5, 0.05, 54, "bold", ACID, { letterSpacing: 2, effect: { shadow: { color: MAG, x: 4, y: 0 } } }),
    { kind: "dot", x: 0.1, y: 0.088, size: 5, color: ACID, glow: 8 },
    label("SYS.ONLINE  {date}", 0.12, 0.088, 14, "mono", ACID, { weight: 700, align: "left", letterSpacing: 3 }),
    ...glitch,
    { kind: "pattern", pattern: "scanlines", color: "#FFFFFF", spacing: 4, size: 1, opacity: 0.05 },
  ],
  text: { area: area(50, 1652, 500, 90, CP_W, CP_H), fontSize: 50, minFontSize: 18, maxLines: 1, effect: { shadow: { color: MAG, x: 3, y: 0 } } },
  defaults: { text: "online forever", font: "bold", align: "center" },
  tags: ["cyber", "neon", "glitch", "acid", "green", "y2k", "future", "hacker"],
  badge: "new",
  card: { stage: "#14141C", accent: ACID },
  preview: { people: [4, 5, 7, 1] },
});

export const Y2K = [chromeDreams, pinkDigital, retroComputer, cyberPop];
