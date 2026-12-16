import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Flame, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { CATEGORY_META } from "../../data/templates";
import type { PhotoTemplate } from "../../types";
import { cssBackground } from "../../services/canvasService";
import { ThemeArtwork } from "./ThemeArtwork";

type Props = {
  templates: PhotoTemplate[];
  onStart: (id: string) => void;
  /** Total number of themes, for the closing "see all" card. */
  total: number;
  label: string;
};

/**
 * Horizontal, snap-scrolling carousel of real theme previews. Native scrolling does
 * the work; the buttons only move to the neighbouring card (looping at the ends),
 * and a polite status line reports where the rail settled.
 */
export function TemplateRail({ templates, onStart, total, label }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pendingLeft = useRef<number | null>(null);
  const settledIndex = useRef(0);
  const [status, setStatus] = useState("");
  const slideCount = templates.length + 1;

  /** Snap positions of every slide, clamped to what the track can actually reach. */
  const positions = (track: HTMLDivElement) => {
    const pad = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
    const max = track.scrollWidth - track.clientWidth;
    return Array.from(track.children, (el) => Math.min(Math.max((el as HTMLElement).offsetLeft - pad, 0), max));
  };

  const go = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const pos = positions(track);
    const from = pendingLeft.current ?? track.scrollLeft;
    const max = track.scrollWidth - track.clientWidth;
    // Build on a scroll already in flight so quick clicks keep stepping forward.
    const target = dir === 1 ? (pos.find((x) => x > from + 2) ?? 0) : ([...pos].reverse().find((x) => x < from - 2) ?? max);
    pendingLeft.current = target;
    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    track.scrollTo({ left: target, behavior: smooth ? "smooth" : "auto" });
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const settle = () => {
      pendingLeft.current = null;
      const pos = positions(track);
      let index = 0;
      pos.forEach((x, i) => {
        if (Math.abs(x - track.scrollLeft) < Math.abs(pos[index] - track.scrollLeft)) index = i;
      });
      if (index === settledIndex.current) return;
      settledIndex.current = index;
      const name = templates[index]?.name ?? `All ${total} themes`;
      setStatus(`${name}, ${index + 1} of ${slideCount}`);
    };
    if ("onscrollend" in window) {
      track.addEventListener("scrollend", settle);
      return () => track.removeEventListener("scrollend", settle);
    }
    let timer = 0;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 140);
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      track.removeEventListener("scroll", onScroll);
    };
  }, [templates, total, slideCount]);

  const control =
    "inline-flex size-11 touch-manipulation items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className="relative">
      <div className="mb-6 flex justify-end gap-2">
        <button type="button" onClick={() => go(-1)} className={control}>
          <ArrowLeft className="size-4" aria-hidden />
          <span className="sr-only">Previous theme</span>
        </button>
        <button type="button" onClick={() => go(1)} className={control}>
          <ArrowRight className="size-4" aria-hidden />
          <span className="sr-only">Next theme</span>
        </button>
      </div>

      <div
        ref={trackRef}
        role="group"
        aria-label="Themes"
        className="rail relative -mx-4 flex touch-manipulation snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto overscroll-x-contain px-4 pb-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8"
      >
        {templates.map((t, i) => {
          const strip = t.height / t.width > 2;
          const meta = CATEGORY_META[t.category];
          return (
            <div key={t.id} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slideCount}`} className="shrink-0 snap-start">
              <button
                type="button"
                onClick={() => onStart(t.id)}
                className={`group relative flex h-full flex-col rounded-[26px] bg-white/[0.04] p-3 text-left ring-1 ring-white/10 transition-colors duration-200 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  strip ? "w-[230px] sm:w-[250px]" : "w-[300px] sm:w-[360px]"
                }`}
              >
                <span
                  className="relative flex h-[380px] items-center justify-center overflow-hidden rounded-[18px] sm:h-[420px]"
                  style={{ background: `color-mix(in oklab, ${t.card.stage} 70%, #1d1b23)` }}
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 opacity-40"
                    style={{ background: cssBackground(t.background), maskImage: "radial-gradient(circle at 50% 40%, black, transparent 70%)" }}
                  />
                  <span
                    className={`relative block transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-1.5 motion-safe:group-hover:rotate-[-1.5deg] ${
                      strip ? "h-[88%]" : "w-[84%]"
                    }`}
                    style={{ aspectRatio: `${t.width} / ${t.height}` }}
                  >
                    <ThemeArtwork template={t} renderWidth={strip ? 260 : 500} className="rounded-[4px] shadow-[0_24px_40px_-20px_rgb(0_0_0/0.7)]" />
                  </span>
                  {t.badge && (
                    <span
                      className={`absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase shadow-sm ${
                        t.badge === "popular" ? "bg-[#FFD23F] text-[#3A2A00]" : "bg-white text-ink"
                      }`}
                    >
                      {t.badge === "popular" ? <Flame className="size-3" aria-hidden /> : <Sparkles className="size-3" aria-hidden />}
                      {t.badge === "popular" ? "Popular" : "New"}
                    </span>
                  )}
                </span>
                <span className="flex items-center justify-between gap-3 px-2 pt-4 pb-1">
                  <span className="min-w-0">
                    <span className="block font-display text-[16px] font-bold text-white">{t.name}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-white/60">
                      <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: meta.color === "#2B2B33" ? "#C9A85A" : meta.color }} />
                      {meta.label}
                    </span>
                  </span>
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-transform duration-200 motion-safe:group-hover:rotate-45">
                    <ArrowUpRight className="size-4" aria-hidden />
                    <span className="sr-only">Shoot with {t.name}</span>
                  </span>
                </span>
              </button>
            </div>
          );
        })}

        <div role="group" aria-roledescription="slide" aria-label={`${slideCount} of ${slideCount}`} className="shrink-0 snap-start">
          <Link
            to="/templates"
            viewTransition
            className="group relative flex h-full w-[230px] flex-col justify-between rounded-[26px] bg-white p-6 text-ink transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:hover:-translate-y-1 sm:w-[250px]"
          >
            <span className="font-hand text-[26px] leading-none font-semibold text-plum">and more…</span>
            <span>
              <span className="block font-display text-[64px] leading-[0.85] font-extrabold tracking-[-0.05em]">{total}</span>
              <span className="mt-2 block text-[17px] leading-tight font-bold">themes in the studio</span>
              <span className="mt-1 block text-[13px] text-ink-soft">Search, filter by universe, pick yours.</span>
            </span>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[13px] font-semibold text-white">
              Open the studio <ArrowRight className="size-3.5 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}
