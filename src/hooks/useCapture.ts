import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { captureFrame, isVideoReady } from "../services/captureService";
import type { CapturedPhoto } from "../types";
import { useCountdown } from "./useCountdown";

/** How long the "flash" lasts and the pause before the next countdown starts. */
export const FLASH_MS = 320;
export const BETWEEN_SHOTS_MS = 1100;

export type CapturePhase = "idle" | "countdown" | "flash" | "between";

type Options = {
  videoRef: RefObject<HTMLVideoElement | null>;
  countdownSeconds: number;
  onCapture: (index: number, photo: CapturedPhoto) => void;
};

/**
 * Runs a capture sequence over a list of slot indices:
 * countdown → grab frame → flash → short pause → next.
 * Only one sequence can run at a time, so repeated clicks never double-capture.
 */
export function useCapture({ videoRef, countdownSeconds, onCapture }: Options) {
  const { remaining, start: startCountdown, cancel: cancelCountdown } = useCountdown();
  const [phase, setPhase] = useState<CapturePhase>("idle");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const runningRef = useRef(false);
  const cancelledRef = useRef(false);
  const waitRef = useRef<{ timer: number; resolve: (ok: boolean) => void } | null>(null);
  const onCaptureRef = useRef(onCapture);
  useEffect(() => {
    onCaptureRef.current = onCapture;
  }, [onCapture]);

  const wait = useCallback(
    (ms: number) =>
      new Promise<boolean>((resolve) => {
        const timer = window.setTimeout(() => {
          waitRef.current = null;
          resolve(true);
        }, ms);
        waitRef.current = { timer, resolve };
      }),
    [],
  );

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    cancelCountdown();
    if (waitRef.current) {
      window.clearTimeout(waitRef.current.timer);
      waitRef.current.resolve(false);
      waitRef.current = null;
    }
  }, [cancelCountdown]);

  const run = useCallback(
    async (indices: number[]) => {
      if (runningRef.current || indices.length === 0) return;
      if (!isVideoReady(videoRef.current)) {
        setError("The camera isn't ready yet. Give it a second and try again.");
        return;
      }
      runningRef.current = true;
      cancelledRef.current = false;
      setError(null);

      try {
        for (let i = 0; i < indices.length; i++) {
          const index = indices[i];
          setActiveIndex(index);
          setPhase("countdown");
          const finished = await startCountdown(countdownSeconds);
          if (!finished || cancelledRef.current) break;

          const video = videoRef.current;
          if (!isVideoReady(video)) throw new Error("The camera stopped before the photo was taken.");
          setPhase("flash");
          setFlashKey((k) => k + 1);
          const photo = await captureFrame(video);
          if (cancelledRef.current) {
            URL.revokeObjectURL(photo.url);
            break;
          }
          onCaptureRef.current(index, photo);

          const isLast = i === indices.length - 1;
          if (!(await wait(FLASH_MS))) break;
          if (!isLast) {
            setPhase("between");
            if (!(await wait(BETWEEN_SHOTS_MS))) break;
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Capture failed. Please try again.");
      } finally {
        runningRef.current = false;
        setPhase("idle");
        setActiveIndex(null);
      }
    },
    [startCountdown, countdownSeconds, videoRef, wait],
  );

  // Never leave timers running after the Camera Studio unmounts.
  useEffect(() => cancel, [cancel]);

  return {
    phase,
    isRunning: phase !== "idle",
    activeIndex,
    remaining,
    flashKey,
    error,
    clearError: () => setError(null),
    run,
    cancel,
  };
}
