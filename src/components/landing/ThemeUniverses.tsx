import type { CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { CATEGORIES, getTemplateById, TEMPLATES, templateMatchesCategory } from "../../data/templates";
import type { PhotoTemplate, TemplateCategory } from "../../types";
import { CATEGORY_ICONS } from "../template/categoryIcons";
import { ThemeArtwork } from "../template/ThemeArtwork";

/** A print placed on a tile. Sized by height so strips and covers share one scale. */
type Print = { id: string; style: CSSProperties };

type TileArt = {
  /** Tile surface: the category's art direction in CSS. */
  bg: string;
  /** Subtle texture laid over the surface (halftone, screentone, polka…). */
  texture?: string;
  ink: string;
  sub: string;
  prints: Print[];
  /** Grid placement. DOM order already matches visual order, no dense packing. */
  place: string;
};

const p = (id: string, style: CSSProperties): Print => ({ id, style });

const ART: Record<TemplateCategory, TileArt> = {
  superhero: {
    bg: "radial-gradient(circle at 88% 8%, #D7263D 0%, transparent 48%), linear-gradient(160deg, #1B2F73 0%, #0B1233 100%)",
    texture: "radial-gradient(rgb(255 255 255 / 0.10) 1.2px, transparent 1.6px) 0 0 / 14px 14px",
    ink: "#FFFFFF",
    sub: "rgb(255 255 255 / 0.72)",
    prints: [
      p("cosmic-guardian", { height: "78%", left: "5%", bottom: "-34%", rotate: "-7deg", zIndex: 1 }),
      p("dark-vigilante", { height: "60%", right: "31%", bottom: "-9%", rotate: "-6deg", zIndex: 2 }),
      p("web-hero", { height: "72%", right: "4%", bottom: "-12%", rotate: "5deg", zIndex: 3 }),
    ],
    place: "col-span-2 row-span-2",
  },
  kpop: {
    bg: "radial-gradient(circle at 50% -10%, #FF4FA3 0%, transparent 62%), linear-gradient(180deg, #6A1B9A 0%, #1A0B2E 100%)",
    texture: "repeating-conic-gradient(from 0deg at 50% -10%, rgb(255 255 255 / 0.05) 0deg 6deg, transparent 6deg 18deg)",
    ink: "#FFFFFF",
    sub: "rgb(255 255 255 / 0.72)",
    prints: [
      p("backstage-pass", { height: "56%", right: "-12%", bottom: "-8%", rotate: "9deg", zIndex: 1 }),
      p("idol-night", { height: "47%", left: "6%", bottom: "5%", rotate: "-6deg", zIndex: 2 }),
    ],
    place: "row-span-2",
  },
  anime: {
    bg: "#EFEFEF",
    texture: "radial-gradient(rgb(17 17 17 / 0.16) 1px, transparent 1.4px) 0 0 / 7px 7px",
    ink: "#111111",
    sub: "#4A4A4A",
    prints: [p("manga-panel", { height: "92%", right: "-6%", bottom: "-34%", rotate: "7deg" })],
    place: "",
  },
  y2k: {
    bg: "linear-gradient(135deg, #F4F4F7 0%, #C9CBD6 35%, #FFFFFF 55%, #DCC8F7 80%, #F7C6E4 100%)",
    ink: "#2E2A3A",
    sub: "#5E5870",
    prints: [
      p("chrome-dreams", { height: "122%", right: "15%", bottom: "-46%", rotate: "8deg", zIndex: 1 }),
      p("cyber-pop", { height: "122%", right: "-10%", bottom: "-64%", rotate: "-6deg", zIndex: 2 }),
    ],
    place: "",
  },
  vintage: {
    bg: "radial-gradient(circle at 80% 100%, #6B4A2B 0%, transparent 60%), #3A2E22",
    texture: "repeating-linear-gradient(90deg, rgb(255 240 220 / 0.035) 0 1px, transparent 1px 5px)",
    ink: "#F6EAD7",
    sub: "rgb(246 234 215 / 0.7)",
    prints: [
      p("film-roll", { height: "126%", right: "13%", bottom: "-58%", rotate: "-9deg", zIndex: 1 }),
      p("polaroid-grid", { height: "62%", right: "-16%", bottom: "-12%", rotate: "8deg", zIndex: 2 }),
    ],
    place: "",
  },
  kawaii: {
    bg: "#FDE3EA",
    texture: "radial-gradient(rgb(255 255 255 / 0.9) 2.5px, transparent 3px) 0 0 / 18px 18px",
    ink: "#5A2A3A",
    sub: "#8A5566",
    prints: [
      p("pink-diary", { height: "122%", right: "14%", bottom: "-62%", rotate: "-8deg", zIndex: 1 }),
      p("sticker-book", { height: "64%", right: "-13%", bottom: "-12%", rotate: "6deg", zIndex: 2 }),
    ],
    place: "",
  },
  cinematic: {
    bg: "linear-gradient(180deg, #0E0E10 0%, #221D16 100%)",
    texture: "repeating-linear-gradient(0deg, rgb(255 255 255 / 0.03) 0 1px, transparent 1px 4px)",
    ink: "#F2F0EA",
    sub: "#C9B27A",
    prints: [
      p("noir-film", { height: "106%", right: "-6%", bottom: "-44%", rotate: "6deg" }),
    ],
    place: "",
  },
  seasonal: {
    bg: "radial-gradient(circle at 15% 0%, rgb(255 210 63 / 0.35) 0%, transparent 50%), #2E1A5C",
    texture:
      "radial-gradient(circle, #FFD23F 1.6px, transparent 2px) 0 0 / 34px 30px, radial-gradient(circle, #FF5FB0 1.6px, transparent 2px) 17px 15px / 34px 30px",
    ink: "#FFFFFF",
    sub: "rgb(255 255 255 / 0.72)",
    prints: [
      p("summer-vibes", { height: "122%", right: "14%", bottom: "-62%", rotate: "-9deg", zIndex: 1 }),
      p("birthday-party", { height: "64%", right: "-13%", bottom: "-14%", rotate: "7deg", zIndex: 2 }),
    ],
    place: "",
  },
};

function count(c: TemplateCategory) {
  return TEMPLATES.filter((t) => templateMatchesCategory(t, c)).length;
}

/** "Eight universes": one tile per category, each opening the studio pre-filtered. */
export function ThemeUniverses() {
  return (
    <ul className="grid auto-rows-[196px] grid-cols-2 gap-3 sm:auto-rows-[220px] sm:gap-4 lg:auto-rows-[250px] lg:grid-cols-4">
      {CATEGORIES.map((c) => {
        const art = ART[c.id];
        const Icon = CATEGORY_ICONS[c.id];
        const big = c.id === "superhero";
        const tall = c.id === "kpop";
        const n = count(c.id);
        const prints = art.prints.map((pr) => ({ ...pr, t: getTemplateById(pr.id) })).filter((x): x is Print & { t: PhotoTemplate } => !!x.t);
        return (
          <li key={c.id} className={`reveal ${art.place}`}>
            <Link
              to={`/templates?category=${c.id}`}
              viewTransition
              className="group @container relative isolate block h-full overflow-hidden rounded-[26px] sm:rounded-[30px]"
              style={{ background: art.bg, color: art.ink }}
            >
              <article className="flex h-full flex-col p-4 sm:p-6">
                {art.texture && <span aria-hidden className="absolute inset-0 -z-10" style={{ background: art.texture }} />}

                <span
                  aria-hidden
                  className="inline-flex size-8 items-center justify-center rounded-full sm:size-9"
                  style={{ backgroundColor: c.color === "#2B2B33" ? "#C9A85A" : c.color, color: "#FFFFFF" }}
                >
                  <Icon className="size-4" />
                </span>

                <h3
                  className={`relative z-10 mt-3 font-display leading-[0.95] font-extrabold tracking-[-0.035em] ${
                    big ? "max-w-[15ch] text-[clamp(1.6rem,8cqi,3.4rem)]" : "max-w-[9ch] text-[clamp(1rem,9cqi,1.75rem)]"
                  }`}
                  style={{ color: art.ink }}
                >
                  {c.label}
                </h3>
                <p
                  className={`relative z-10 mt-2 text-[13px] leading-snug sm:text-[14px] ${big || tall ? "max-w-[24ch]" : "hidden max-w-[16ch] @[300px]:block"}`}
                  style={{ color: art.sub }}
                >
                  {c.tagline}
                </p>

                <span className="relative z-10 mt-auto inline-flex w-fit items-center gap-1.5 rounded-full bg-white/90 py-1 pr-1 pl-3 text-[12px] font-semibold text-ink shadow-sm backdrop-blur-sm sm:text-[13px]">
                  {n} themes
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-ink text-white transition-transform duration-200 motion-safe:group-hover:rotate-45">
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  </span>
                </span>
              </article>

              {/* On narrow single tiles the title takes more of the width, so the prints step aside. */}
              <span
                aria-hidden
                className={`pointer-events-none absolute inset-0 ${big || tall ? "" : "translate-x-[14%] translate-y-[10%] @[230px]:translate-x-0 @[230px]:translate-y-0"}`}
              >
                {prints.map(({ id, style, t }) => (
                  <span
                    key={id}
                    className="absolute block transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-2"
                    style={{ ...style, aspectRatio: `${t.width} / ${t.height}` }}
                  >
                    <ThemeArtwork
                      template={t}
                      renderWidth={big ? 360 : 240}
                      className="rounded-[4px] shadow-[0_18px_34px_-14px_rgb(0_0_0/0.6)]"
                    />
                  </span>
                ))}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
