import { useId } from "react";
import { Check, CircleAlert } from "lucide-react";
import type { CustomTemplateMode } from "../../types";

type Props = {
  value: CustomTemplateMode;
  onChange: (mode: CustomTemplateMode) => void;
  /** What the upload analysis suggests. */
  recommended: CustomTemplateMode;
  /** The design has see-through areas (frame mode needs them). */
  transparent: boolean;
};

const MODES: { id: CustomTemplateMode; title: string; body: string }[] = [
  { id: "frame", title: "Transparent frame", body: "Photos sit behind your design and show through its transparent areas." },
  { id: "background", title: "Background", body: "Your design sits behind the photos, which are placed on top." },
];

/** Stacked-layers icon: which layer is on top makes the mode obvious at a glance. */
function LayerDiagram({ mode }: { mode: CustomTemplateMode }) {
  const design = (
    <g key="design">
      <rect x="6" y="4" width="28" height="36" rx="3" fill="#8875C7" />
      <rect x="11" y="9" width="18" height="12" rx="1.5" fill={mode === "frame" ? "#FFFFFF" : "#C9BCEB"} opacity={mode === "frame" ? 0.9 : 1} />
      <rect x="11" y="24" width="18" height="12" rx="1.5" fill={mode === "frame" ? "#FFFFFF" : "#C9BCEB"} opacity={mode === "frame" ? 0.9 : 1} />
    </g>
  );
  const photos = (
    <g key="photos">
      <rect x="11" y="9" width="18" height="12" rx="1.5" fill="#F3B8C6" />
      <rect x="11" y="24" width="18" height="12" rx="1.5" fill="#F3B8C6" />
      <circle cx="20" cy="15" r="3" fill="#FFFFFF" opacity="0.85" />
      <circle cx="20" cy="30" r="3" fill="#FFFFFF" opacity="0.85" />
    </g>
  );
  return (
    <svg viewBox="0 0 40 44" className="size-11 shrink-0" aria-hidden>
      {mode === "frame" ? (
        <>
          {photos}
          <path fillRule="evenodd" d="M9 4h22a3 3 0 0 1 3 3v30a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm2 5v12h18V9H11Zm0 15v12h18V24H11Z" fill="#594A83" />
        </>
      ) : (
        <>
          {design}
          {photos}
        </>
      )}
    </svg>
  );
}

export function ModePicker({ value, onChange, recommended, transparent }: Props) {
  const labelId = useId();
  return (
    <div>
      <p id={labelId} className="text-[13px] font-semibold text-ink">
        Design mode
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="mt-2 grid gap-2">
        {MODES.map((m) => {
          const selected = m.id === value;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={selected}
              data-mode={m.id}
              onClick={() => onChange(m.id)}
              className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-[border-color,background-color,box-shadow] duration-150 ${
                selected ? "border-plum bg-lavender-soft/45 shadow-[0_0_0_1px_var(--color-plum)]" : "border-line bg-surface hover:border-lavender/60"
              }`}
            >
              <LayerDiagram mode={m.id} />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-[14px] font-bold text-ink">{m.title}</span>
                  {m.id === recommended && (
                    <span className="rounded-full bg-success/12 px-2 py-0.5 text-[10.5px] font-bold tracking-wide text-success uppercase">Recommended</span>
                  )}
                </span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-soft">{m.body}</span>
              </span>
              <span
                aria-hidden
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-plum bg-plum text-white" : "border-line"}`}
              >
                {selected && <Check className="size-3" strokeWidth={3.5} />}
              </span>
            </button>
          );
        })}
      </div>
      {value === "frame" && !transparent && (
        <p role="alert" className="mt-2 flex gap-2 rounded-xl bg-warning/12 px-3 py-2.5 text-[12.5px] leading-snug text-ink">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          Your design has no transparent areas, so photos behind it would be hidden. Background mode is the right fit.
        </p>
      )}
    </div>
  );
}
