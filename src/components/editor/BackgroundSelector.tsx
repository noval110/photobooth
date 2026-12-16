import { BACKGROUND_SWATCHES } from "../../data/editorOptions";
import type { BackgroundValue, PhotoTemplate } from "../../types";
import { cssBackground } from "../../services/canvasService";
import { CustomColorSwatch, Swatch } from "./Swatch";

type Props = {
  template: PhotoTemplate;
  value: BackgroundValue;
  onChange: (value: BackgroundValue) => void;
};

const isPreset = (value: BackgroundValue) =>
  value === "template" || value === "transparent" || BACKGROUND_SWATCHES.some((s) => s.value === value);

export function backgroundName(template: PhotoTemplate, value: BackgroundValue) {
  if (value === "template") return template.design ? "As designed" : `${template.name} original`;
  if (value === "transparent") return "Transparent (PNG)";
  return BACKGROUND_SWATCHES.find((s) => s.value === value)?.name ?? `Custom ${value.toUpperCase()}`;
}

export function BackgroundSelector({ template, value, onChange }: Props) {
  const custom = !isPreset(value);
  const design = template.design;
  return (
    <div>
      <div role="radiogroup" aria-label="Background colour" className="flex flex-wrap gap-3">
        {design ? (
          // An uploaded design is its own background: "as designed" keeps its transparent areas.
          <Swatch
            label={design.transparent ? "As designed (keeps transparency)" : "As designed"}
            color={design.transparent ? undefined : template.backgroundColor}
            selected={value === "template"}
            onSelect={() => onChange("template")}
            className={design.transparent ? "bg-checker" : ""}
          />
        ) : (
          <Swatch
            label={`${template.name} original`}
            color={template.backgroundColor}
            background={cssBackground(template.background)}
            selected={value === "template"}
            onSelect={() => onChange("template")}
          />
        )}
        {BACKGROUND_SWATCHES.filter((s) => s.value.toLowerCase() !== template.backgroundColor.toLowerCase()).map(
          (swatch) => (
            <Swatch
              key={swatch.id}
              label={swatch.name}
              color={swatch.value}
              selected={value === swatch.value}
              onSelect={() => onChange(swatch.value)}
            />
          ),
        )}
        {!design && (
          <Swatch
            label="Transparent (PNG only)"
            selected={value === "transparent"}
            onSelect={() => onChange("transparent")}
            className="bg-checker"
          />
        )}
        <CustomColorSwatch
          label="Custom background colour"
          value={custom ? value : "#C9BCEB"}
          selected={custom}
          onChange={onChange}
        />
      </div>
      <p className="mt-3 text-[13px] text-ink-soft" aria-live="polite">
        <span className="font-semibold text-ink">{backgroundName(template, value)}</span>
        {value === "transparent" && " · JPG downloads use a white background."}
        {design && value === "template" && design.transparent && " · JPG downloads use a white background."}
      </p>
      {design && (
        <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
          {design.transparent
            ? "A colour fills the transparent parts of your design that photos don't cover."
            : "Your design covers the whole canvas, so a colour only shows where the design is see-through."}
        </p>
      )}
    </div>
  );
}
