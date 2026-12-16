import { Check } from "lucide-react";

export const SETUP_STEPS = [
  { id: "upload", label: "Upload design", short: "Upload" },
  { id: "slots", label: "Photo slots", short: "Slots" },
  { id: "preview", label: "Preview", short: "Preview" },
  { id: "use", label: "Use template", short: "Use" },
] as const;

export type SetupStepId = (typeof SETUP_STEPS)[number]["id"];

type Props = {
  current: SetupStepId;
  /** Steps that can be opened right now (later ones need a design first). */
  reachable: (id: SetupStepId) => boolean;
  onChange: (id: SetupStepId) => void;
};

/** The four stages of the custom template flow. Finished and available stages are clickable. */
export function SetupSteps({ current, reachable, onChange }: Props) {
  const currentIndex = SETUP_STEPS.findIndex((s) => s.id === current);
  return (
    <nav aria-label="Template setup">
      <ol className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {SETUP_STEPS.map((step, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          const enabled = reachable(step.id);
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onChange(step.id)}
                disabled={!enabled || active}
                aria-current={active ? "step" : undefined}
                className={`group flex w-full flex-col gap-2 rounded-xl px-1 pt-1 pb-1.5 text-left transition-colors disabled:cursor-default ${enabled && !active ? "hover:bg-mist" : ""}`}
              >
                <span aria-hidden className={`h-1 w-full rounded-full transition-colors duration-300 ${active || done ? "bg-plum" : "bg-line"}`} />
                <span className="flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      active ? "bg-plum text-white" : done ? "bg-lavender-soft text-plum" : "bg-mist text-ink-muted"
                    }`}
                  >
                    {done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={`truncate text-[12px] font-semibold sm:text-[13px] ${active ? "text-ink" : enabled ? "text-ink-soft" : "text-ink-muted"}`}>
                    <span className="sr-only">Step {i + 1}: </span>
                    <span className="xl:hidden">{step.short}</span>
                    <span className="hidden xl:inline">{step.label}</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
