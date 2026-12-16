import { ArrowRight } from "lucide-react";
import { FEATURED_COLLECTIONS, getTemplateById, type Collection } from "../../data/templates";
import type { PhotoTemplate, TemplateCategory } from "../../types";
import { ThemeArtwork } from "./ThemeArtwork";

type Props = {
  onExplore: (category: TemplateCategory) => void;
};

const STYLE: Record<Collection["layout"], { bg: string; ink: string; sub: string }> = {
  // Superhero: deep navy with a red flare, prints fanned like trading cards
  fan: { bg: "radial-gradient(circle at 80% 10%, #D7263D 0%, transparent 45%), linear-gradient(160deg, #14245C, #0B1233)", ink: "#FFFFFF", sub: "rgb(255 255 255 / 0.7)" },
  // Y2K: brushed chrome into lilac
  row: { bg: "linear-gradient(135deg, #F4F4F7 0%, #C9CBD6 35%, #FFFFFF 55%, #DCC8F7 80%, #F7C6E4 100%)", ink: "#2E2A3A", sub: "#5E5870" },
  // K-Pop: stage pink into violet
  stack: { bg: "radial-gradient(circle at 50% 0%, #FF4FA3 0%, transparent 60%), linear-gradient(180deg, #6A1B9A, #1A0B2E)", ink: "#FFFFFF", sub: "rgb(255 255 255 / 0.72)" },
};

function Composition({ layout, templates }: { layout: Collection["layout"]; templates: PhotoTemplate[] }) {
  if (layout === "fan") {
    // Sized by height so tall strips and 4:5 covers fan out at the same scale.
    const pos = [
      { left: "4%", rotate: "-12deg", z: 1 },
      { left: "32%", rotate: "-1deg", z: 3 },
      { left: "62%", rotate: "10deg", z: 2 },
    ];
    return (
      <div className="relative h-full w-full" aria-hidden>
        {templates.map((t, i) => (
          <div
            key={t.id}
            className="absolute bottom-[-12%] h-[92%] transition-transform duration-300 motion-safe:group-hover:-translate-y-2"
            style={{ left: pos[i].left, rotate: pos[i].rotate, zIndex: pos[i].z, aspectRatio: `${t.width} / ${t.height}` }}
          >
            <ThemeArtwork template={t} renderWidth={320} className="rounded-[4px] shadow-[0_24px_40px_-16px_rgb(0_0_0/0.7)]" />
          </div>
        ))}
      </div>
    );
  }
  if (layout === "row") {
    return (
      <div className="flex h-full items-end justify-center gap-[5%] px-[6%]" aria-hidden>
        {templates.map((t, i) => (
          <div
            key={t.id}
            className="transition-transform duration-300 motion-safe:group-hover:-translate-y-2"
            style={{ height: t.height > t.width * 2 ? "92%" : "62%", aspectRatio: `${t.width} / ${t.height}`, translate: `0 ${[8, -10, 14][i]}%` }}
          >
            <ThemeArtwork template={t} renderWidth={220} className="rounded-[4px] shadow-[0_18px_30px_-14px_rgb(70_40_110/0.55)]" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="relative h-full w-full" aria-hidden>
      {templates.map((t, i) => (
        <div
          key={t.id}
          className="absolute transition-transform duration-300 motion-safe:group-hover:-translate-y-2"
          style={{
            bottom: `${-8 + i * 4}%`,
            left: `${14 + i * 18}%`,
            height: t.height > t.width * 2 ? "96%" : "70%",
            aspectRatio: `${t.width} / ${t.height}`,
            rotate: `${[-6, 3, 9][i]}deg`,
            zIndex: 3 - i,
          }}
        >
          <ThemeArtwork template={t} renderWidth={260} className="rounded-[6px] shadow-[0_20px_36px_-14px_rgb(0_0_0/0.65)]" />
        </div>
      ))}
    </div>
  );
}

/** Three big collection cards, each with its own art direction. Clicking filters the gallery. */
export function FeaturedCollections({ onExplore }: Props) {
  return (
    <section aria-labelledby="featured-heading">
      <div className="flex items-end justify-between gap-4">
        <h2 id="featured-heading" className="text-[24px] leading-tight font-extrabold tracking-[-0.03em] sm:text-[28px]">
          Featured collections
        </h2>
        <p className="hidden text-[14px] text-ink-soft sm:block">Hand-picked universes to start from</p>
      </div>
      <ul className="mt-5 grid gap-4 md:grid-cols-3 lg:grid-cols-[1.25fr_1fr_1fr]">
        {FEATURED_COLLECTIONS.map((c) => {
          const style = STYLE[c.layout];
          const templates = c.templateIds.map(getTemplateById).filter((t): t is PhotoTemplate => !!t);
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onExplore(c.category)}
                className="group relative flex h-[320px] w-full flex-col overflow-hidden rounded-[30px] text-left sm:h-[360px]"
                style={{ background: style.bg }}
              >
                <span className="relative z-10 p-6">
                  <span className="block text-[22px] leading-tight font-extrabold tracking-[-0.02em]" style={{ color: style.ink }}>
                    {c.title}
                  </span>
                  <span className="mt-1 block max-w-[16rem] text-[13.5px]" style={{ color: style.sub }}>
                    {c.blurb}
                  </span>
                </span>
                <span className="relative min-h-0 flex-1">
                  <Composition layout={c.layout} templates={templates} />
                </span>
                <span className="absolute right-5 bottom-5 z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-ink shadow-soft transition-transform duration-200 motion-safe:group-hover:translate-x-0.5">
                  Explore <ArrowRight className="size-3.5" aria-hidden />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
