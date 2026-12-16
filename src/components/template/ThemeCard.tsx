import { Check, Flame, Images, Sparkles } from "lucide-react";
import { CATEGORY_META } from "../../data/templates";
import type { PhotoTemplate } from "../../types";
import { inkFor } from "../../utils/imageUtils";
import { ThemeArtwork } from "./ThemeArtwork";

type Props = {
  template: PhotoTemplate;
  selected: boolean;
  index: number;
  onSelect: (id: string) => void;
};

/** Card shape follows the artwork: landscape themes get a wide card, posters/strips a tall one. */
export function themeShape(t: PhotoTemplate): "wide" | "tall" {
  return t.width > t.height ? "wide" : "tall";
}

export function ThemeCard({ template, selected, index, onSelect }: Props) {
  const shape = themeShape(template);
  const ratio = template.height / template.width;
  const meta = CATEGORY_META[template.category];
  // Prints lie slightly askew; they straighten when hovered or selected.
  const tilt = [-2.2, 1.6, -1, 2.4, -1.8, 1.1][index % 6];
  const sizing = shape === "wide" ? "w-[86%]" : ratio > 1.45 ? "h-[86%]" : "w-[76%]";

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => onSelect(template.id)}
      className={`group flex flex-col text-left ${shape === "wide" ? "col-span-2" : ""}`}
    >
      <span
        className={`relative flex w-full items-center justify-center overflow-hidden rounded-[28px] transition-[box-shadow,translate] duration-200 ease-out motion-safe:group-hover:-translate-y-1 ${
          shape === "wide" ? "aspect-[16/10]" : "aspect-[4/5]"
        }`}
        style={{
          backgroundColor: template.card.stage,
          boxShadow: selected ? `0 0 0 3px var(--color-canvas), 0 0 0 6px ${template.card.accent}` : "0 0 0 1px rgb(36 35 42 / 0.06)",
        }}
      >
        {/* Soft spotlight so the print reads as an object on a surface. */}
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgb(255_255_255/0.22),transparent_65%)]" />
        <span
          className={`relative block transition-[rotate,scale] duration-300 ease-out motion-safe:group-hover:scale-[1.03] ${sizing}`}
          style={{ aspectRatio: `${template.width} / ${template.height}`, rotate: selected ? "0deg" : `${tilt}deg` }}
        >
          <ThemeArtwork
            template={template}
            renderWidth={shape === "wide" ? 640 : 380}
            className="rounded-[4px] shadow-[0_22px_40px_-18px_rgb(0_0_0/0.55)]"
          />
        </span>

        {template.badge && (
          <span
            className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold sm:top-3.5 sm:left-3.5 sm:px-2.5 sm:py-1 sm:text-[11px] tracking-wide uppercase shadow-sm ${
              template.badge === "popular" ? "bg-[#FFD23F] text-[#3A2A00]" : "bg-white text-ink"
            }`}
          >
            {template.badge === "popular" ? <Flame className="size-3" aria-hidden /> : <Sparkles className="size-3" aria-hidden />}
            {template.badge === "popular" ? "Popular" : "New"}
          </span>
        )}

        <span
          className={`absolute top-3.5 right-3.5 flex size-8 items-center justify-center rounded-full ring-2 ring-white/80 transition-[opacity,scale] duration-200 ${
            selected ? "scale-100 opacity-100" : "scale-75 opacity-0"
          }`}
          style={{ backgroundColor: template.card.accent }}
          aria-hidden
        >
          <Check className="size-4" strokeWidth={3} style={{ color: inkFor(template.card.accent) }} />
        </span>
      </span>

      <span className="flex items-start justify-between gap-3 px-1.5 pt-3.5">
        <span className="min-w-0">
          <span className="block font-display text-[16px] leading-tight font-bold text-ink">{template.name}</span>
          <span className="mt-1 flex items-center gap-1.5 text-[12.5px] text-ink-soft">
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: meta.color }} aria-hidden />
            {meta.label}
          </span>
        </span>
        <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-mist px-2 py-1 text-[11.5px] font-semibold text-ink-soft tabular-nums">
          <Images className="size-3" aria-hidden />
          {template.photoCount}
          <span className="sr-only"> photos</span>
        </span>
      </span>
    </button>
  );
}
