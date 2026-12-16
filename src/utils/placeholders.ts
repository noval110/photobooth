/**
 * Original flat-illustration portraits used ONLY for template previews in the
 * gallery and on the landing page. They are never used as captured photos.
 * Everything is drawn procedurally, so there are no external image assets.
 */

type HairStyle = "bob" | "bun" | "curly" | "short" | "long" | "pony" | "buzz";
type Expression = "smile" | "grin" | "wink" | "joy" | "o";

type Person = {
  x: number;
  scale: number;
  skin: string;
  hair: string;
  style: HairStyle;
  shirt: string;
  face: Expression;
  tilt?: number;
  glasses?: boolean;
  peace?: boolean;
  clip?: string;
};

type Portrait = { bg: [string, string]; bokeh?: string; people: Person[] };

const SKIN = ["#F6D2B8", "#E9B48F", "#C98A5E", "#8D5A3B", "#5E3B26"];

const PORTRAITS: Portrait[] = [
  { bg: ["#FFD6E0", "#F5A3BC"], bokeh: "#FFFFFF", people: [{ x: 0.5, scale: 1, skin: SKIN[0], hair: "#2B1D16", style: "bob", shirt: "#FFFFFF", face: "smile", peace: true }] },
  { bg: ["#D9D2FF", "#A99BF0"], people: [{ x: 0.5, scale: 1, skin: SKIN[2], hair: "#1A1A1A", style: "curly", shirt: "#FFD93B", face: "grin", tilt: -0.08 }] },
  {
    bg: ["#FFE7C7", "#F4B886"],
    bokeh: "#FFF6E5",
    people: [
      { x: 0.33, scale: 0.86, skin: SKIN[1], hair: "#5A3825", style: "long", shirt: "#E8604C", face: "joy", tilt: 0.1 },
      { x: 0.68, scale: 0.9, skin: SKIN[3], hair: "#1A1A1A", style: "short", shirt: "#2F80ED", face: "wink", tilt: -0.08 },
    ],
  },
  { bg: ["#CFF1E6", "#8FD6C2"], people: [{ x: 0.5, scale: 1.05, skin: SKIN[0], hair: "#E9D3A0", style: "pony", shirt: "#594A83", face: "smile", glasses: true }] },
  { bg: ["#FCE38A", "#F3A65E"], bokeh: "#FFFFFF", people: [{ x: 0.5, scale: 1, skin: SKIN[4], hair: "#1A1A1A", style: "buzz", shirt: "#FFFFFF", face: "grin", peace: true }] },
  { bg: ["#F7C6FF", "#B98BF4"], people: [{ x: 0.5, scale: 1, skin: SKIN[1], hair: "#4B3F8F", style: "bun", shirt: "#111111", face: "o", clip: "#FFD93B" }] },
  {
    bg: ["#C8E2FF", "#7FB2F0"],
    people: [
      { x: 0.3, scale: 0.82, skin: SKIN[2], hair: "#2B1D16", style: "bun", shirt: "#FF7AA8", face: "smile", tilt: 0.12 },
      { x: 0.7, scale: 0.86, skin: SKIN[0], hair: "#B04A5A", style: "bob", shirt: "#FFFFFF", face: "joy", tilt: -0.1 },
    ],
  },
  { bg: ["#FFD1C2", "#F08E7C"], people: [{ x: 0.5, scale: 1.08, skin: SKIN[3], hair: "#2B1D16", style: "long", shirt: "#3BB89B", face: "wink" }] },
  { bg: ["#E5E1D8", "#BDB4A4"], people: [{ x: 0.5, scale: 1, skin: SKIN[1], hair: "#3A2A20", style: "short", shirt: "#2B2B2B", face: "smile", glasses: true }] },
  {
    bg: ["#DDF7C9", "#9ED97D"],
    bokeh: "#FFFFFF",
    people: [
      { x: 0.28, scale: 0.72, skin: SKIN[0], hair: "#C98C4F", style: "curly", shirt: "#FFD93B", face: "joy", tilt: 0.1 },
      { x: 0.52, scale: 0.8, skin: SKIN[4], hair: "#1A1A1A", style: "pony", shirt: "#E8604C", face: "grin" },
      { x: 0.76, scale: 0.72, skin: SKIN[2], hair: "#2B1D16", style: "short", shirt: "#2F80ED", face: "smile", tilt: -0.1 },
    ],
  },
];

export const PORTRAIT_COUNT = PORTRAITS.length;

function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * (1 + amount))));
  return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawPerson(ctx: CanvasRenderingContext2D, p: Person, w: number, h: number) {
  const r = h * 0.16 * p.scale;
  const cx = p.x * w;
  const cy = h * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.tilt ?? 0);

  // Hair that sits behind the head
  ctx.fillStyle = p.hair;
  if (p.style === "long") {
    ctx.beginPath();
    ctx.ellipse(0, r * 0.7, r * 1.12, r * 1.75, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.style === "bob") {
    ctx.beginPath();
    ctx.ellipse(0, r * 0.15, r * 1.15, r * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.style === "curly") {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.9 - r * 0.1, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.style === "pony") {
    ctx.beginPath();
    ctx.ellipse(r * 0.95, r * 0.35, r * 0.34, r * 0.85, -0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.style === "bun") {
    ctx.beginPath();
    ctx.arc(0, -r * 1.1, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shoulders + neck
  ctx.fillStyle = p.shirt;
  ctx.beginPath();
  ctx.ellipse(0, r * 3.05, r * 2.15, r * 1.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade(p.skin, -0.12);
  ctx.beginPath();
  ctx.ellipse(0, r * 1.15, r * 0.42, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Collar
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.ellipse(0, r * 1.4, r * 0.5, r * 0.28, 0, 0, Math.PI);
  ctx.fill();

  // Ears + head
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(-r * 0.86, r * 0.08, r * 0.17, 0, Math.PI * 2);
  ctx.arc(r * 0.86, r * 0.08, r * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.86, r, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair on top of the head
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  if (p.style === "buzz") {
    ctx.ellipse(0, -r * 0.42, r * 0.84, r * 0.6, 0, Math.PI, 0);
  } else if (p.style === "short") {
    ctx.ellipse(0, -r * 0.35, r * 0.92, r * 0.72, 0, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.25, -r * 0.42, r * 0.62, r * 0.32, 0.25, 0, Math.PI * 2);
  } else if (p.style === "curly") {
    ctx.ellipse(0, -r * 0.5, r * 0.9, r * 0.55, 0, Math.PI, 0);
  } else {
    // Fringe for bob / long / pony / bun
    ctx.ellipse(0, -r * 0.42, r * 0.9, r * 0.62, 0, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.38, r * 0.55, r * 0.3, -0.3, 0, Math.PI * 2);
  }
  ctx.fill();
  if (p.clip) {
    ctx.fillStyle = p.clip;
    ctx.beginPath();
    ctx.arc(r * 0.62, -r * 0.62, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Face
  const ink = "#2A1E1A";
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  const eyeY = r * 0.02;
  const eye = (ex: number, closed: boolean) => {
    if (closed) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + r * 0.06, r * 0.11, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, r * 0.07, r * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  eye(-r * 0.32, p.face === "joy");
  eye(r * 0.32, p.face === "joy" || p.face === "wink");

  // Blush
  ctx.fillStyle = "rgba(240, 110, 130, 0.32)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.5, r * 0.28, r * 0.16, r * 0.09, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.5, r * 0.28, r * 0.16, r * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mouth
  ctx.fillStyle = ink;
  if (p.face === "grin" || p.face === "joy") {
    ctx.beginPath();
    ctx.ellipse(0, r * 0.4, r * 0.24, r * 0.17, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(-r * 0.17, r * 0.4, r * 0.34, r * 0.05);
  } else if (p.face === "o") {
    ctx.beginPath();
    ctx.ellipse(0, r * 0.45, r * 0.09, r * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, r * 0.28, r * 0.2, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  if (p.glasses) {
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.strokeStyle = "#1A1A1A";
    ctx.beginPath();
    ctx.arc(-r * 0.32, eyeY, r * 0.22, 0, Math.PI * 2);
    ctx.moveTo(r * 0.54, eyeY);
    ctx.arc(r * 0.32, eyeY, r * 0.22, 0, Math.PI * 2);
    ctx.moveTo(-r * 0.1, eyeY);
    ctx.lineTo(r * 0.1, eyeY);
    ctx.stroke();
  }
  ctx.restore();

  if (p.peace) {
    // A hand throwing a peace sign beside the face.
    ctx.save();
    ctx.translate(cx + r * 1.35, cy + r * 0.55);
    ctx.rotate(0.15);
    ctx.fillStyle = p.skin;
    ctx.strokeStyle = shade(p.skin, -0.25);
    ctx.lineWidth = Math.max(1, r * 0.04);
    for (const [dx, rot] of [
      [-r * 0.12, -0.22],
      [r * 0.12, 0.18],
    ] as const) {
      ctx.save();
      ctx.translate(dx, -r * 0.2);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.roundRect(-r * 0.09, -r * 0.62, r * 0.18, r * 0.66, r * 0.09);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.roundRect(-r * 0.26, -r * 0.2, r * 0.52, r * 0.5, r * 0.18);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawPortrait(portrait: Portrait, w: number, h: number, seed: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const bg = ctx.createLinearGradient(0, 0, w * 0.4, h);
  bg.addColorStop(0, portrait.bg[0]);
  bg.addColorStop(1, portrait.bg[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const light = ctx.createRadialGradient(w * 0.8, h * 0.12, 0, w * 0.8, h * 0.12, w * 0.65);
  light.addColorStop(0, "rgba(255,255,255,0.5)");
  light.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);

  if (portrait.bokeh) {
    const rand = seeded(seed * 97 + 13);
    ctx.fillStyle = portrait.bokeh;
    for (let i = 0; i < 9; i++) {
      ctx.globalAlpha = 0.12 + rand() * 0.2;
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h * 0.6, 8 + rand() * 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  for (const person of portrait.people) drawPerson(ctx, person, w, h);
  return canvas;
}

const cache = new Map<number, HTMLCanvasElement>();

function portrait(index: number) {
  const i = ((index % PORTRAIT_COUNT) + PORTRAIT_COUNT) % PORTRAIT_COUNT;
  let c = cache.get(i);
  if (!c) {
    c = drawPortrait(PORTRAITS[i], 640, 480, i + 1);
    cache.set(i, c);
  }
  return c;
}

/** Four illustrated portraits; `people` picks which ones (defaults to 0–3). */
export function getPlaceholderPhotos(people: number[] = [0, 1, 2, 3]): HTMLCanvasElement[] {
  return Array.from({ length: 4 }, (_, i) => portrait(people[i] ?? i));
}
