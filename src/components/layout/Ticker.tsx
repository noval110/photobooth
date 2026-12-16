import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { getFont } from "../../data/editorOptions";
import { CATEGORY_META, getTemplateById } from "../../data/templates";
import type { FontId, PhotoTemplate } from "../../types";

/** One caption per universe, straight from the themes' own defaults. */
const ROLL = ["web-hero", "idol-night", "chrome-dreams", "manga-panel", "pink-digital", "film-roll", "pink-diary", "birthday-party", "noir-film"]
  .map(getTemplateById)
  .filter((t): t is PhotoTemplate => !!t);

/** Optical size per caption font, so wide display faces don't dominate the band. */
const SCALE: Record<FontId, number> = { comic: 1, bold: 0.78, pixel: 0.52, serif: 0.98, caveat: 1.2, mono: 0.74, jakarta: 0.86 };

function Spark({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0 sm:size-6" style={{ color }} aria-hidden>
      <path d="M12 0c.9 6.4 5.6 11.1 12 12-6.4.9-11.1 5.6-12 12-.9-6.4-5.6-11.1-12-12C6.4 11.1 11.1 6.4 12 0Z" fill="currentColor" />
    </svg>
  );
}

/**
 * Tilted marquee band: each theme's caption in its own caption font, credited
 * with the theme name. Moves only when the user hasn't asked for reduced motion,
 * and always has a Pause control (WCAG 2.2.2 for auto-moving content > 5s).
 */
export function Ticker() {
  const [paused, setPaused] = useState(false);
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-6 pr-6 sm:gap-8 sm:pr-8" aria-hidden={hidden || undefined}>
      {ROLL.map((t) => {
        const font = getFont(t.defaults.font);
        const color = CATEGORY_META[t.category].color;
        return (
          <li key={t.id} className="flex items-center gap-6 sm:gap-8">
            <span className="flex items-baseline gap-2.5">
              <span
                className="leading-none whitespace-nowrap"
                style={{
                  fontFamily: `"${font.family}"`,
                  fontWeight: font.weight,
                  fontSize: `calc(clamp(30px, 3vw, 40px) * ${SCALE[t.defaults.font]})`,
                  letterSpacing: t.defaults.font === "comic" ? "0.04em" : undefined,
                }}
              >
                {t.defaults.text}
              </span>
              <span className="rounded-full border border-canvas/25 px-2 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap text-canvas/60 uppercase">
                {t.name}
              </span>
            </span>
            <Spark color={color === "#2B2B33" ? "#C9A85A" : color} />
          </li>
        );
      })}
    </ul>
  );

  return (
    <section aria-label="Captions from the themes" className="relative z-10 -my-2 overflow-hidden py-6">
      <div className="relative -mx-6 -rotate-[1.6deg] bg-ink py-4 text-canvas shadow-[0_18px_40px_-24px_rgb(36_35_42/0.6)] sm:py-5">
        <div className="marquee-track flex w-max" data-paused={paused}>
          {row(false)}
          {row(true)}
        </div>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="absolute top-1/2 right-8 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-canvas text-ink shadow-soft transition-colors hover:bg-blush-soft sm:right-10"
        >
          {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
          <span className="sr-only">{paused ? "Play" : "Pause"} scrolling captions</span>
        </button>
      </div>
    </section>
  );
}
