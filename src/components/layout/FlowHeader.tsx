import { ArrowLeft, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { PageContainer } from "./PageContainer";

const STEPS = ["Style", "Capture", "Edit", "Download"] as const;
export type FlowStepIndex = 0 | 1 | 2 | 3;

type Props = {
  step: FlowStepIndex;
  back: { to: string; label: string };
};

/** Header for the photobooth flow: back link, brand, and where you are in the 4 steps. */
export function FlowHeader({ step, back }: Props) {
  return (
    <header className="sticky top-0 z-40 bg-canvas/85 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/75">
      <PageContainer className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3">
        <Link
          to={back.to}
          viewTransition
          className="inline-flex w-fit items-center gap-2 rounded-full py-2 pr-3 text-sm font-medium text-ink-soft transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden />
          <span className="hidden sm:inline">{back.label}</span>
          <span className="sm:hidden">Back</span>
        </Link>

        <div className="justify-self-center">
          <Logo />
        </div>

        <div className="justify-self-end">
          <ol className="hidden items-center gap-1.5 lg:flex" aria-label="Photobooth progress">
            {STEPS.map((label, i) => {
              const done = i < step;
              const current = i === step;
              return (
                <li key={label} className="flex items-center gap-1.5" aria-current={current ? "step" : undefined}>
                  <span
                    className={`flex size-5 items-center justify-center rounded-full text-[11px] font-bold ${
                      current
                        ? "bg-plum text-white"
                        : done
                          ? "bg-lavender-soft text-plum"
                          : "bg-mist text-ink-muted"
                    }`}
                  >
                    {done ? <Check className="size-3" strokeWidth={3} aria-hidden /> : i + 1}
                  </span>
                  <span className={`text-[13px] font-medium ${current ? "text-ink" : "text-ink-soft"}`}>{label}</span>
                  {i < STEPS.length - 1 && <span className="mx-1 h-px w-4 bg-line" aria-hidden />}
                </li>
              );
            })}
          </ol>
          <p className="text-[13px] font-medium text-ink-soft lg:hidden">
            <span className="sr-only">Progress: </span>
            Step {step + 1}
            <span className="text-ink-muted">/4</span>
          </p>
        </div>
      </PageContainer>
      <div className="h-px bg-line">
        <div
          className="h-px bg-plum transition-[width] duration-300"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          aria-hidden
        />
      </div>
    </header>
  );
}
