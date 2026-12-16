type Props = {
  photos: (unknown | null)[];
  activeIndex: number | null;
};

export function CaptureProgress({ photos, activeIndex }: Props) {
  const count = photos.filter(Boolean).length;
  const total = photos.length;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-[13px] font-semibold text-ink">Session progress</p>
        <p className="font-display text-sm font-bold tabular-nums text-ink" aria-live="polite">
          {count}
          <span className="text-ink-muted">/{total}</span>
          <span className="sr-only"> photos taken</span>
        </p>
      </div>
      <div
        className="mt-2.5 grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
        role="progressbar"
        aria-label="Photos taken"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={count}
      >
        {photos.map((photo, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-colors duration-300 ${
              photo ? "bg-plum" : i === activeIndex ? "animate-pulse bg-lavender" : "bg-line"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
