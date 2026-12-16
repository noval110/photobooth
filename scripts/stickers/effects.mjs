/**
 * Comic effects: sound-effect bursts, power effects and speech bubbles.
 * Lettering uses Bangers, embedded in each SVG (an SVG drawn as an image
 * cannot reach the page's web fonts).
 */
import fs from "node:fs";
import path from "node:path";
import { blobPath, el, g, polar, pt, starPoints } from "./svg.mjs";

const O = "#1D1A2E";
const stroke = (d, color, w, extra = {}) => el("path", { d, fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra });

const fontFile = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../../node_modules/@fontsource/bangers/files/bangers-latin-400-normal.woff2");
const FONT_CSS = `@font-face{font-family:"SnapComic";src:url(data:font/woff2;base64,${fs.readFileSync(fontFile).toString("base64")}) format("woff2");}`;

/** Comic lettering with a hard drop shadow and a thick outline. */
function word(text, x, y, size, fill, { rotate = 0, shadow = O, outline = O, sw = size * 0.11, spacing = 2 } = {}) {
  const common = { x, y, "font-family": "SnapComic", "font-size": size, "text-anchor": "middle", "letter-spacing": spacing, transform: rotate ? `rotate(${rotate} ${x} ${y})` : undefined };
  return g(
    {},
    el("text", { ...common, x: x + size * 0.05, y: y + size * 0.06, fill: shadow, stroke: shadow, "stroke-width": sw, "stroke-linejoin": "round" }, [text]),
    el("text", { ...common, fill, stroke: outline, "stroke-width": sw, "stroke-linejoin": "round", "paint-order": "stroke" }, [text]),
  );
}

const halftone = (D, color = "#FFFFFF", alpha = 0.35) => D.pattern(14, 14, `<circle cx="7" cy="7" r="2.6" fill="${color}" fill-opacity="${alpha}"/>`);

const fxItem = (id, label, draw) => ({ id, label, style: FONT_CSS, draw });

export const soundFx = {
  collection: "effects",
  character: { id: "sfx", name: "Sound effects", blurb: "Big noises for big moments." },
  items: [
    fxItem("pow", "POW!", (D) =>
      g(
        {},
        el("polygon", { points: starPoints(320, 320, 250, 165, 14, -Math.PI / 2, 0.16, 7), fill: "#FFD23F", stroke: O, "stroke-width": 11, "stroke-linejoin": "round" }),
        el("polygon", { points: starPoints(320, 320, 250, 165, 14, -Math.PI / 2, 0.16, 7), fill: halftone(D, "#E8A100", 0.6), cut: false }),
        el("polygon", { points: starPoints(320, 320, 170, 118, 12, -Math.PI / 2 + 0.2, 0.12, 3), fill: "#FF5A36", stroke: O, "stroke-width": 8, "stroke-linejoin": "round" }),
        word("POW!", 322, 372, 150, "#FFFFFF", { rotate: -8 }),
      ),
    ),
    fxItem("boom", "BOOM!", (D) => {
      const pts = Array.from({ length: 18 }, (_, i) => polar([320, 320], i % 2 ? 196 : 246, (i / 18) * Math.PI * 2));
      return g(
        {},
        ...[[90, 140, 22], [560, 170, 16], [540, 500, 24], [110, 500, 14]].map(([x, y, r]) => el("circle", { cx: x, cy: y, r, fill: "#FF8A00", stroke: O, "stroke-width": 7 })),
        el("path", { d: blobPath(pts, 1.4), fill: D.radial([[0, "#FFF3A0"], [0.45, "#FFB020"], [1, "#FF4B2B"]]), stroke: O, "stroke-width": 11, "stroke-linejoin": "round" }),
        el("path", { d: blobPath(pts.map(([x, y]) => [320 + (x - 320) * 0.62, 320 + (y - 320) * 0.62]), 1.4), fill: "#FFE66B", opacity: 0.7, cut: false }),
        word("BOOM!", 322, 368, 140, "#FFE14D", { rotate: 6 }),
      );
    }),
    fxItem("wham", "WHAM!", (D) =>
      g(
        {},
        el("polygon", { points: starPoints(320, 300, 260, 150, 11, -Math.PI / 2 + 0.15, 0.22, 11), fill: "#3A86FF", stroke: O, "stroke-width": 11, "stroke-linejoin": "round" }),
        el("polygon", { points: starPoints(320, 300, 260, 150, 11, -Math.PI / 2 + 0.15, 0.22, 11), fill: halftone(D, "#FFFFFF", 0.3), cut: false }),
        el("polygon", { points: starPoints(320, 300, 170, 110, 10, -Math.PI / 2, 0.1, 5), fill: "#BDE0FF", stroke: O, "stroke-width": 8, "stroke-linejoin": "round" }),
        word("WHAM!", 322, 348, 128, "#FFD23F", { rotate: -10 }),
      ),
    ),
  ],
};

export const powerFx = {
  collection: "effects",
  character: { id: "power", name: "Power effects", blurb: "Lightning, impacts and web splats." },
  items: [
    fxItem("lightning", "Lightning", (D) =>
      g(
        {},
        el("polygon", { points: "310,40 450,40 372,250 474,250 236,600 300,330 196,330", fill: D.linear([[0, "#FFF7B0"], [0.5, "#FFD23F"], [1, "#FF9F1C"]]), stroke: O, "stroke-width": 12, "stroke-linejoin": "round" }),
        stroke("M330,66 L280,300", "#FFFFFF", 9, { cut: false, opacity: 0.75 }),
        ...[[150, 160, 196, 200], [500, 120, 470, 170], [520, 330, 568, 340], [160, 420, 120, 440]].map(([a, b, c, d]) => stroke(`M${a},${b} L${c},${d}`, O, 10)),
      ),
    ),
    fxItem("impact", "Impact", () => {
      const lines = Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + 0.1;
        return stroke(`M${pt(polar([320, 320], 210, a))} L${pt(polar([320, 320], 270 + (i % 3) * 18, a))}`, O, 12);
      });
      return g(
        {},
        lines,
        el("polygon", { points: starPoints(320, 320, 200, 96, 12, -Math.PI / 2, 0.28, 4), fill: "#FFFFFF", stroke: O, "stroke-width": 10, "stroke-linejoin": "round" }),
        el("polygon", { points: starPoints(320, 320, 120, 62, 10, -Math.PI / 2 + 0.3, 0.2, 9), fill: "#FFE14D", stroke: O, "stroke-width": 7, "stroke-linejoin": "round" }),
      );
    }),
    fxItem("web", "Web splat", () => {
      const c = [320, 320];
      const spokes = Array.from({ length: 10 }, (_, i) => -Math.PI / 2 + (i / 10) * Math.PI * 2 + (i % 2 ? 0.08 : -0.05));
      const len = (i) => 236 + ((i * 37) % 3) * 16;
      const ring = (r) =>
        spokes
          .map((a, i) => {
            const p1 = polar(c, r, a);
            const p2 = polar(c, r, spokes[(i + 1) % spokes.length]);
            const mid = polar(c, r * 0.8, (a + spokes[(i + 1) % spokes.length] + (i === spokes.length - 1 ? Math.PI * 2 : 0)) / 2);
            return `${i ? "" : `M${pt(p1)}`} Q${pt(mid)} ${pt(p2)}`;
          })
          .join(" ");
      const web = [...spokes.map((a, i) => `M${pt(c)} L${pt(polar(c, len(i), a))}`), ring(80), ring(150), ring(214)].join(" ");
      return g(
        {},
        stroke(web, "#1D3A5F", 15),
        stroke(web, "#FFFFFF", 7),
        el("path", { d: blobPath(Array.from({ length: 10 }, (_, i) => polar(c, i % 2 ? 34 : 50, (i / 10) * Math.PI * 2))), fill: "#FFFFFF", stroke: "#1D3A5F", "stroke-width": 7 }),
        ...spokes.filter((_, i) => i % 3 === 0).map((a, i) => el("circle", { cx: polar(c, len(i * 3) + 14, a)[0], cy: polar(c, len(i * 3) + 14, a)[1], r: 9, fill: "#FFFFFF", stroke: "#1D3A5F", "stroke-width": 5 })),
      );
    }),
  ],
};

export const bubbles = {
  collection: "effects",
  character: { id: "bubbles", name: "Speech bubbles", blurb: "Say it loud." },
  items: [
    fxItem("omg", "OMG!", () =>
      g(
        {},
        el("path", { d: "M320,120 C470,120 560,190 560,280 C560,370 470,430 330,430 C300,430 272,428 246,422 L170,490 L190,404 C120,374 80,330 80,280 C80,190 170,120 320,120Z", fill: "#FFFFFF", stroke: O, "stroke-width": 11, "stroke-linejoin": "round" }),
        word("OMG!", 322, 326, 132, "#FF4F8B", { rotate: -4 }),
      ),
    ),
    fxItem("lets-go", "LET'S GO!", (D) =>
      g(
        {},
        el("polygon", { points: starPoints(320, 290, 290, 220, 22, 0, 0.1, 13).split(" ").map((p) => { const [x, y] = p.split(",").map(Number); return `${320 + (x - 320) * 1.05},${290 + (y - 290) * 0.62}`; }).join(" "), fill: "#FFE14D", stroke: O, "stroke-width": 11, "stroke-linejoin": "round" }),
        el("polygon", { points: starPoints(320, 290, 290, 220, 22, 0, 0.1, 13).split(" ").map((p) => { const [x, y] = p.split(",").map(Number); return `${320 + (x - 320) * 1.05},${290 + (y - 290) * 0.62}`; }).join(" "), fill: halftone(D, "#FF9F1C", 0.55), cut: false }),
        word("LET'S GO!", 322, 322, 96, "#7C3AED", { rotate: -3, spacing: 3 }),
      ),
    ),
    fxItem("hmm", "HMM...", () =>
      g(
        {},
        el("circle", { cx: 150, cy: 470, r: 22, fill: "#FFFFFF", stroke: O, "stroke-width": 9 }),
        el("circle", { cx: 108, cy: 530, r: 13, fill: "#FFFFFF", stroke: O, "stroke-width": 8 }),
        el("path", { d: blobPath([[320, 150], [420, 140], [520, 200], [540, 290], [500, 380], [400, 420], [300, 420], [200, 400], [130, 330], [140, 220], [220, 160]], 1.15), fill: "#FFFFFF", stroke: O, "stroke-width": 11, "stroke-linejoin": "round" }),
        word("HMM...", 336, 326, 120, "#1D1A2E", { rotate: 0, shadow: "#C9C3E8", outline: "#FFFFFF", sw: 4 }),
      ),
    ),
  ],
};
