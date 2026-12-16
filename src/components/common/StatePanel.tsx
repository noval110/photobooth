import type { ReactNode } from "react";
import { CircleAlert, LoaderCircle } from "lucide-react";

type StatePanelProps = {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  tone?: "neutral" | "danger";
  compact?: boolean;
  className?: string;
};

/** Shared layout for loading, empty, error and permission states. */
export function StatePanel({ icon, title, description, actions, tone = "neutral", compact, className = "" }: StatePanelProps) {
  return (
    <div
      className={`flex flex-col items-center text-center ${compact ? "gap-3 px-6 py-8" : "gap-4 px-6 py-14"} ${className}`}
    >
      <div
        className={`flex size-12 items-center justify-center rounded-2xl ${
          tone === "danger" ? "bg-danger/10 text-danger" : "bg-lavender-soft text-plum"
        }`}
        aria-hidden
      >
        {icon}
      </div>
      <div className="max-w-sm">
        <h2 className="text-lg font-bold">{title}</h2>
        {description && <div className="mt-1.5 text-sm leading-relaxed text-ink-soft">{description}</div>}
      </div>
      {actions && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{actions}</div>}
    </div>
  );
}

export function LoadingState({ title = "Loading…", description }: { title?: string; description?: ReactNode }) {
  return (
    <div role="status" aria-live="polite">
      <StatePanel icon={<LoaderCircle className="size-5 animate-spin" />} title={title} description={description} compact />
    </div>
  );
}

export function EmptyState(props: Omit<StatePanelProps, "tone">) {
  return <StatePanel {...props} />;
}

export function ErrorState(props: Omit<StatePanelProps, "tone" | "icon"> & { icon?: ReactNode }) {
  return (
    <div role="alert">
      <StatePanel tone="danger" icon={props.icon ?? <CircleAlert className="size-5" />} {...props} />
    </div>
  );
}
