import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { inkFor } from "../../utils/imageUtils";

type SwatchProps = {
  label: string;
  selected: boolean;
  onSelect: () => void;
  color?: string;
  className?: string;
  children?: ReactNode;
  /** Pill-shaped swatch that fits a short label. */
  wide?: boolean;
  /** CSS background (e.g. a gradient) shown instead of the flat colour. */
  background?: string;
};

/** Round colour chip used by background and text colour pickers. */
export function Swatch({ label, selected, onSelect, color, className = "", children, wide, background }: SwatchProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      title={label}
      onClick={onSelect}
      className={`relative flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border ${wide ? "px-3" : "w-9"} border-black/10 transition-shadow duration-150 ${
        selected ? "ring-2 ring-plum ring-offset-2 ring-offset-surface" : "hover:ring-1 hover:ring-ink-muted hover:ring-offset-1"
      } ${className}`}
      style={background ? { background } : color ? { backgroundColor: color } : undefined}
    >
      {children}
      {selected && !children && (
        <Check className="size-4" strokeWidth={3} style={{ color: color ? inkFor(color) : undefined }} aria-hidden />
      )}
    </button>
  );
}

type CustomColorProps = {
  label: string;
  value: string;
  selected: boolean;
  onChange: (hex: string) => void;
};

/** Native colour picker presented as a swatch. */
export function CustomColorSwatch({ label, value, selected, onChange }: CustomColorProps) {
  return (
    <label
      title={label}
      className={`relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/10 transition-shadow duration-150 focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-lavender ${
        selected ? "ring-2 ring-plum ring-offset-2 ring-offset-surface" : "hover:ring-1 hover:ring-ink-muted hover:ring-offset-1"
      }`}
      style={{
        background: selected
          ? value
          : "conic-gradient(from 90deg, #F3B8C6, #E6A23C, #F6EFE3, #8BD3B4, #8875C7, #594A83, #F3B8C6)",
      }}
    >
      <span className="sr-only">{label}</span>
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
      {selected && <Check className="pointer-events-none size-4" strokeWidth={3} style={{ color: inkFor(value) }} aria-hidden />}
    </label>
  );
}
