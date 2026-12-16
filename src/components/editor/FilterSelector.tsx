import { Check } from "lucide-react";
import { FILTERS } from "../../data/editorOptions";
import type { FilterId } from "../../types";

type Props = {
  value: FilterId;
  sampleUrl: string | null;
  onChange: (filter: FilterId) => void;
};

/** Filter tiles preview the same CSS filter string the canvas renderer applies. */
export function FilterSelector({ value, sampleUrl, onChange }: Props) {
  return (
    <div role="radiogroup" aria-label="Photo filter" className="grid grid-cols-5 gap-2">
      {FILTERS.map((filter) => {
        const selected = filter.id === value;
        return (
          <button
            key={filter.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(filter.id)}
            className="group flex flex-col items-center gap-1.5"
          >
            <span
              className={`relative block aspect-square w-full overflow-hidden rounded-xl bg-mist transition-shadow duration-150 ${
                selected ? "ring-2 ring-plum ring-offset-2 ring-offset-surface" : "group-hover:ring-1 group-hover:ring-line"
              }`}
            >
              {sampleUrl && (
                <img
                  src={sampleUrl}
                  alt=""
                  className="size-full object-cover"
                  style={{ filter: filter.css }}
                  draggable={false}
                />
              )}
              {filter.overlay && (
                <span
                  className="absolute inset-0"
                  style={{ backgroundColor: filter.overlay.color, opacity: filter.overlay.alpha }}
                  aria-hidden
                />
              )}
              {selected && (
                <span className="absolute right-1 bottom-1 flex size-4.5 items-center justify-center rounded-full bg-plum text-white">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </span>
              )}
            </span>
            <span className={`text-[12px] font-semibold ${selected ? "text-ink" : "text-ink-soft"}`}>{filter.name}</span>
          </button>
        );
      })}
    </div>
  );
}
