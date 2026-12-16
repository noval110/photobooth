import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import { useId, type ReactNode } from "react";
import { TEXT_COLORS, TEXT_FONTS, TEXT_MAX_LENGTH } from "../../data/editorOptions";
import type { CustomText, TextAlign } from "../../types";
import { SegmentedControl } from "../common/SegmentedControl";
import { CustomColorSwatch, Swatch } from "./Swatch";

type Props = {
  value: CustomText;
  autoInk: string;
  onChange: (text: Partial<CustomText>) => void;
};

const ALIGN_OPTIONS: { value: TextAlign; label: ReactNode; ariaLabel: string }[] = [
  { value: "left", label: <AlignLeft className="size-4" aria-hidden />, ariaLabel: "Align left" },
  { value: "center", label: <AlignCenter className="size-4" aria-hidden />, ariaLabel: "Align center" },
  { value: "right", label: <AlignRight className="size-4" aria-hidden />, ariaLabel: "Align right" },
];

function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  const Tag = htmlFor ? "label" : "p";
  return (
    <Tag htmlFor={htmlFor} className="mb-2 block text-[13px] font-semibold text-ink">
      {children}
    </Tag>
  );
}

export function TextEditor({ value, autoInk, onChange }: Props) {
  const inputId = useId();
  const counterId = useId();
  const presetColor = TEXT_COLORS.some((c) => c.value === value.color);
  const remaining = TEXT_MAX_LENGTH - value.content.length;

  return (
    <div className="space-y-6">
      <div>
        <FieldLabel htmlFor={inputId}>Caption</FieldLabel>
        <div className="relative">
          <input
            id={inputId}
            type="text"
            value={value.content}
            maxLength={TEXT_MAX_LENGTH}
            onChange={(e) => onChange({ content: e.target.value })}
            placeholder="Write something short…"
            aria-describedby={counterId}
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-line bg-surface pr-16 pl-3.5 text-[15px] text-ink transition-colors placeholder:text-ink-muted hover:border-ink-muted/60 focus:border-lavender focus:outline-none"
          />
          <span
            id={counterId}
            className={`pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[12px] tabular-nums ${
              remaining <= 5 ? "font-semibold text-warning" : "text-ink-muted"
            }`}
          >
            {value.content.length}/{TEXT_MAX_LENGTH}
            <span className="sr-only"> characters used</span>
          </span>
        </div>
        <p className="mt-1.5 text-[12px] text-ink-soft">Long captions shrink automatically to stay inside the design.</p>
      </div>

      <div>
        <FieldLabel>Font</FieldLabel>
        <div role="radiogroup" aria-label="Caption font" className="grid grid-cols-2 gap-2">
          {TEXT_FONTS.map((font) => {
            const selected = font.id === value.font;
            return (
              <button
                key={font.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange({ font: font.id })}
                className={`flex h-14 items-center gap-3 rounded-xl border px-3 text-left transition-colors duration-150 ${
                  selected ? "border-plum bg-mist" : "border-line bg-surface hover:border-ink-muted/60"
                }`}
              >
                <span
                  className="w-8 text-center text-[22px] leading-none text-ink"
                  style={{ fontFamily: `"${font.family}"`, fontWeight: font.weight }}
                  aria-hidden
                >
                  Aa
                </span>
                <span className="text-[13px] font-semibold text-ink">{font.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-x-8 gap-y-6">
        <div>
          <FieldLabel>Alignment</FieldLabel>
          <SegmentedControl
            label="Caption alignment"
            value={value.align}
            options={ALIGN_OPTIONS}
            onChange={(align) => onChange({ align })}
          />
        </div>
        <div className="min-w-0 flex-1">
          <FieldLabel>Colour</FieldLabel>
          <div role="radiogroup" aria-label="Caption colour" className="flex flex-wrap gap-2.5">
            {TEXT_COLORS.map((color) =>
              color.value === "auto" ? (
                <Swatch
                  key={color.value}
                  label="Auto contrast"
                  selected={value.color === "auto"}
                  onSelect={() => onChange({ color: "auto" })}
                  className="bg-surface"
                  wide
                >
                  <span
                    className="size-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: autoInk }}
                    aria-hidden
                  />
                  <span className="text-[12px] font-bold text-ink" aria-hidden>
                    Auto
                  </span>
                </Swatch>
              ) : (
                <Swatch
                  key={color.value}
                  label={color.name}
                  color={color.value}
                  selected={value.color === color.value}
                  onSelect={() => onChange({ color: color.value })}
                />
              ),
            )}
            <CustomColorSwatch
              label="Custom caption colour"
              value={presetColor ? "#E07F99" : value.color}
              selected={!presetColor}
              onChange={(color) => onChange({ color })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
