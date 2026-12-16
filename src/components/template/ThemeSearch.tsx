import { useId } from "react";
import { Search, X } from "lucide-react";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export function ThemeSearch({ value, onChange }: Props) {
  const id = useId();
  return (
    <div role="search" className="relative w-full max-w-md">
      <label htmlFor={id} className="sr-only">
        Search themes and characters
      </label>
      <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-ink-soft" aria-hidden />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onChange("")}
        placeholder="Search themes: hero, idol, manga, chrome…"
        autoComplete="off"
        spellCheck={false}
        className="h-13 w-full rounded-full border border-line bg-surface pr-12 pl-11 text-[15px] text-ink shadow-soft transition-colors placeholder:text-ink-muted hover:border-ink-muted/60 focus:border-plum focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft hover:bg-mist hover:text-ink"
          aria-label="Clear search field"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
