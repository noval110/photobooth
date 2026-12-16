import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

export type EditorTab<T extends string> = { id: T; label: string; icon: ReactNode; content: ReactNode };

type Props<T extends string> = {
  tabs: EditorTab<T>[];
  active: T;
  onChange: (id: T) => void;
};

/** WAI-ARIA tabs with arrow-key navigation. */
export function EditorTabs<T extends string>({ tabs, active, onChange }: Props<T>) {
  const baseId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    let next = index;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="Editor sections" className="grid gap-1 rounded-[18px] bg-mist p-1" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((tab, i) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              id={`${baseId}-tab-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`inline-flex h-[52px] flex-col items-center justify-center gap-1 rounded-[14px] text-[12px] font-semibold transition-colors duration-150 ${
                selected ? "bg-surface text-ink shadow-[0_1px_3px_rgb(36_35_42/0.12)]" : "text-ink-soft hover:text-ink"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`${baseId}-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== active}
          className="animate-fade-in pt-6"
        >
          {tab.id === active && tab.content}
        </div>
      ))}
    </div>
  );
}
