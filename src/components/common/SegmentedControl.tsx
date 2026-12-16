import type { ReactNode } from "react";

type Option<T extends string | number> = { value: T; label: ReactNode; ariaLabel?: string };

type Props<T extends string | number> = {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
};

/** Accessible radio group styled as a pill switcher. */
export function SegmentedControl<T extends string | number>({
  label,
  value,
  options,
  onChange,
  disabled,
  className = "",
}: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex rounded-full bg-mist p-1 ${className}`}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-8 min-w-10 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors duration-150 disabled:opacity-45 ${
              selected ? "bg-surface text-ink shadow-[0_1px_3px_rgb(36_35_42/0.12)]" : "text-ink-soft hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
