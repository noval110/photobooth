import { CATEGORY_META, TEMPLATE_CATEGORIES } from "../../data/templates";
import type { TemplateCategory } from "../../types";
import { CATEGORY_ICONS } from "./categoryIcons";

type Props = {
  value: TemplateCategory | "all";
  counts: Record<TemplateCategory | "all", number>;
  onChange: (value: TemplateCategory | "all") => void;
};

/** Horizontally scrolling category filter. The active chip takes the category's colour. */
export function CategoryNav({ value, counts, onChange }: Props) {
  return (
    <nav aria-label="Theme categories" className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <ul className="flex w-max gap-2">
        {TEMPLATE_CATEGORIES.map((c) => {
          const active = value === c.id;
          const Icon = CATEGORY_ICONS[c.id];
          const color = c.id === "all" ? "#24232A" : CATEGORY_META[c.id].color;
          return (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onChange(c.id)}
                className={`group inline-flex h-11 items-center gap-2 rounded-full border pr-4 pl-3 text-[14px] font-semibold transition-[background-color,border-color,color,box-shadow] duration-150 ${
                  active ? "border-transparent text-white shadow-[0_8px_20px_-10px_var(--chip)]" : "border-line bg-surface text-ink-soft hover:border-ink-muted hover:text-ink"
                }`}
                style={{ ["--chip" as string]: color, backgroundColor: active ? color : undefined }}
              >
                <span
                  className={`flex size-6 items-center justify-center rounded-full transition-colors ${active ? "bg-white/20" : ""}`}
                  style={active ? undefined : { color }}
                >
                  <Icon className="size-3.5" aria-hidden />
                </span>
                {c.label}
                <span className={`text-[12px] tabular-nums ${active ? "text-white/70" : "text-ink-muted"}`}>{counts[c.id]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
