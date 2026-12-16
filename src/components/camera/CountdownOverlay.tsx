type Props = {
  remaining: number | null;
  photoNumber: number | null;
  /** Photos in the session (the template's slot count). */
  total: number;
  between: boolean;
};

/** Big animated 3-2-1 over the live preview. Announced politely to screen readers. */
export function CountdownOverlay({ remaining, photoNumber, total, between }: Props) {
  const showCount = remaining !== null;
  if (!showCount && !between) return null;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
      {showCount && (
        <>
          <span
            key={`${photoNumber}-${remaining}`}
            className="animate-count font-display text-[min(30vw,168px)] leading-none font-extrabold text-white tabular-nums [text-shadow:0_6px_40px_rgb(0_0_0/0.35)]"
            aria-hidden
          >
            {remaining}
          </span>
          {photoNumber !== null && total > 1 && (
            <span className="mt-3 rounded-full bg-black/40 px-3 py-1 text-[13px] font-semibold text-white backdrop-blur-sm">
              Photo {photoNumber} of {total}
            </span>
          )}
        </>
      )}
      {between && !showCount && (
        <span className="animate-fade-in rounded-full bg-black/40 px-4 py-1.5 text-sm font-semibold text-white backdrop-blur-sm">
          Nice! Next pose…
        </span>
      )}
      <span className="sr-only" aria-live="assertive">
        {showCount ? `${remaining}` : ""}
      </span>
    </div>
  );
}
