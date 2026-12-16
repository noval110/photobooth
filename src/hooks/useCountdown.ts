import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Drift-corrected countdown. `start(n)` shows n, n-1 … 1 and resolves `true`
 * exactly n seconds later, or `false` if cancelled.
 */
export function useCountdown() {
  const [remaining, setRemaining] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const resolveRef = useRef<((finished: boolean) => void) | null>(null);

  const cancel = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setRemaining(null);
    const resolve = resolveRef.current;
    resolveRef.current = null;
    resolve?.(false);
  }, []);

  const start = useCallback(
    (seconds: number) => {
      cancel();
      return new Promise<boolean>((resolve) => {
        resolveRef.current = resolve;
        const startedAt = performance.now();
        setRemaining(seconds);

        const schedule = (elapsed: number) => {
          // Aim at the absolute second boundary so timer jitter doesn't accumulate.
          const delay = Math.max(0, startedAt + elapsed * 1000 - performance.now());
          timerRef.current = window.setTimeout(() => {
            const left = seconds - elapsed;
            if (left <= 0) {
              timerRef.current = null;
              resolveRef.current = null;
              setRemaining(null);
              resolve(true);
            } else {
              setRemaining(left);
              schedule(elapsed + 1);
            }
          }, delay);
        };
        schedule(1);
      });
    },
    [cancel],
  );

  useEffect(() => cancel, [cancel]);

  return { remaining, start, cancel };
}
