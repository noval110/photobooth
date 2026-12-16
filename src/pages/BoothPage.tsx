import { useCallback, useEffect, useRef } from "react";
import { ArrowRight, Camera, CircleAlert, FlipHorizontal2, RefreshCcw, RotateCcw, ShieldCheck, Square } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { CameraPreview } from "../components/camera/CameraPreview";
import { CameraSelector } from "../components/camera/CameraSelector";
import { CaptureProgress } from "../components/camera/CaptureProgress";
import { PhotoThumbnail } from "../components/camera/PhotoThumbnail";
import { Button } from "../components/common/Button";
import { SegmentedControl } from "../components/common/SegmentedControl";
import { SessionRecovery } from "../components/common/SessionRecovery";
import { FlowHeader } from "../components/layout/FlowHeader";
import { PageContainer } from "../components/layout/PageContainer";
import { useBooth, useWorkflowStep } from "../context/BoothContext";
import { COUNTDOWN_OPTIONS } from "../data/editorOptions";
import { slotAspect } from "../data/templates";
import { useCamera } from "../hooks/useCamera";
import { useCapture } from "../hooks/useCapture";
import type { CapturedPhoto, PhotoTemplate } from "../types";

const CANCEL_GUARD_MS = 600;

const NUMBER_WORDS = ["zero", "one", "two", "three", "four"];
const photosLabel = (n: number) => `${n} ${n === 1 ? "photo" : "photos"}`;

export function BoothPage() {
  useWorkflowStep("capture");
  const { template } = useBooth();
  const back = template?.design ? { to: "/custom?step=preview", label: "Your template" } : { to: "/templates", label: "Templates" };
  return (
    // The studio is a dark "booth": the same tokens, re-pointed by .studio-dark.
    <div className="studio-dark flex min-h-dvh flex-col bg-canvas text-ink">
      <FlowHeader step={1} back={back} />
      <main className="flex-1 pt-6 pb-16 sm:pt-10">
        <PageContainer>{template ? <CameraStudio template={template} /> : <SessionRecovery reason="no-template" />}</PageContainer>
      </main>
    </div>
  );
}

/** Mounted only while the studio is on screen: unmounting stops the camera. */
function CameraStudio({ template }: { template: PhotoTemplate }) {
  const navigate = useNavigate();
  const { state, photoCount, capturedCount, isComplete, setPhoto, clearPhotos, setCountdown, setCameraStatus } = useBooth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useCamera(videoRef);

  const onCapture = useCallback((index: number, photo: CapturedPhoto) => setPhoto(index, photo), [setPhoto]);
  const capture = useCapture({ videoRef, countdownSeconds: state.countdownDuration, onCapture });
  const { cancel: cancelCapture, run: runCapture, isRunning } = capture;

  useEffect(() => setCameraStatus(camera.status), [camera.status, setCameraStatus]);
  useEffect(() => () => setCameraStatus("idle"), [setCameraStatus]);

  // If the camera drops mid-sequence, stop the sequence instead of capturing black frames.
  useEffect(() => {
    if (camera.status !== "ready") cancelCapture();
  }, [camera.status, cancelCapture]);

  const ready = camera.status === "ready";
  /** When the current sequence started; guards the Cancel button against a double-click on Start. */
  const startedAtRef = useRef(0);
  const begin = useCallback(
    (indices: number[]) => {
      startedAtRef.current = performance.now();
      void runCapture(indices);
    },
    [runCapture],
  );
  const cancelFromButton = () => {
    // Cancel appears where Start was; ignore the second half of a double-click.
    if (performance.now() - startedAtRef.current < CANCEL_GUARD_MS) return;
    cancelCapture();
  };
  const missing = state.photos.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
  const allSlots = state.photos.map((_, i) => i);

  const startCapture = useCallback(() => {
    if (!ready || isRunning) return;
    begin(missing.length ? missing : allSlots);
  }, [ready, isRunning, begin, missing, allSlots]);

  const retakeOne = (index: number) => {
    if (!ready || isRunning) return;
    begin([index]);
  };

  const retakeAll = () => {
    if (!ready || isRunning) return;
    clearPhotos();
    begin(allSlots);
  };

  // Keyboard: Space/Enter to shoot, Escape to cancel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, select, textarea, [contenteditable]")) return;
      if (e.key === "Escape" && isRunning) {
        // Works wherever focus is (focus often rests on a just-disabled Retake button).
        e.preventDefault();
        cancelCapture();
      } else if ((e.key === " " || e.key === "Enter") && !isRunning && !isComplete) {
        // Let focused buttons and links handle Space/Enter natively.
        if (target?.closest("button, a")) return;
        e.preventDefault();
        startCapture();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isRunning, isComplete, startCapture, cancelCapture]);

  /** Every photo exists AND no sequence (e.g. the final flash) is still running. */
  const reviewing = isComplete && !isRunning;
  // Slots can differ in shape (custom templates): frame the camera for the photo being taken next.
  const framingIndex = capture.activeIndex ?? (missing[0] ?? 0);
  const aspect = slotAspect(template, framingIndex);
  const thumbAspect = slotAspect(template, 0);
  const photoNumber = capture.activeIndex !== null ? capture.activeIndex + 1 : null;
  const thumbGrid =
    photoCount === 1
      ? "mx-auto w-full max-w-[220px] grid-cols-1"
      : photoCount === 2
        ? "grid-cols-2"
        : photoCount === 3
          ? "grid-cols-3"
          : thumbAspect < 1.1
            ? "grid-cols-4 lg:grid-cols-2"
            : "grid-cols-2";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
      {/* Left: live camera */}
      <section aria-label="Camera" className="min-w-0">
        <CameraPreview
          videoRef={videoRef}
          status={camera.status}
          error={camera.error}
          resolution={camera.resolution}
          slotAspect={aspect}
          remaining={capture.remaining}
          photoNumber={photoNumber}
          photoTotal={photoCount}
          between={capture.phase === "between"}
          flashKey={capture.flashKey}
          onRetry={camera.retry}
          topRight={
            <CameraSelector
              devices={camera.devices}
              activeDeviceId={camera.activeDeviceId}
              onSelect={camera.selectDevice}
              disabled={isRunning}
            />
          }
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-1 text-[12px] text-ink-soft">
          <p className="inline-flex items-center gap-1.5">
            <FlipHorizontal2 className="size-3.5" aria-hidden />
            Preview is mirrored. Saved photos are not, so text reads correctly.
          </p>
          <p className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-success" aria-hidden />
            Processed on this device. Nothing is uploaded.
          </p>
        </div>
      </section>

      {/* Right: controls */}
      <aside className="flex flex-col gap-6 rounded-[20px] border border-line bg-surface p-5 shadow-soft sm:p-6 lg:self-start">
        <div>
          <p className="text-[12px] font-semibold text-lavender">
            {template.name} · {photosLabel(photoCount)}
          </p>
          <h1 className="mt-1 text-[26px] leading-tight font-extrabold">
            {reviewing ? "Looking good!" : "Ready for your moment?"}
          </h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">
            {reviewing
              ? photoCount === 1
                ? "Review your shot. Retake it, or continue to style your photo."
                : "Review your shots. Retake any photo, or continue to style your strip."
              : photoCount === 1
                ? `We'll count down from ${state.countdownDuration} before your photo. Stay inside the frame.`
                : `We'll count down from ${state.countdownDuration} before each of the ${NUMBER_WORDS[photoCount] ?? photoCount} photos. Stay inside the frame.`}
          </p>
        </div>

        {state.photosLostOnReload && capturedCount === 0 && (
          <p className="flex gap-2 rounded-xl bg-blush-soft px-3.5 py-3 text-[13px] leading-snug text-ink">
            <RefreshCcw className="mt-0.5 size-4 shrink-0 text-plum" aria-hidden />
            The page was refreshed, so your earlier photos were cleared. They're never stored anywhere.
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-ink" id="timer-label">
            Timer
          </span>
          <SegmentedControl
            label="Countdown length"
            value={state.countdownDuration}
            options={COUNTDOWN_OPTIONS.map((s) => ({ value: s, label: `${s}s`, ariaLabel: `${s} seconds` }))}
            onChange={setCountdown}
            disabled={isRunning}
          />
        </div>

        {isRunning ? (
          <Button variant="secondary" size="lg" onClick={cancelFromButton} icon={<Square className="size-3.5 fill-current" aria-hidden />}>
            Cancel
            <kbd className="ml-1 rounded border border-line px-1.5 text-[11px] font-medium text-ink-soft">Esc</kbd>
          </Button>
        ) : isComplete ? (
          <Button size="lg" onClick={() => navigate("/editor", { viewTransition: true })} iconRight={<ArrowRight className="size-4" aria-hidden />}>
            Continue to Editor
          </Button>
        ) : (
          <Button size="lg" onClick={startCapture} disabled={!ready} icon={<Camera className="size-[18px]" aria-hidden />}>
            {capturedCount === 0 ? "Start Capture" : `Capture remaining ${photoCount - capturedCount}`}
          </Button>
        )}

        {capture.error && (
          <p role="alert" className="flex gap-2 rounded-xl bg-danger/8 px-3.5 py-3 text-[13px] text-ink">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
            {capture.error}
          </p>
        )}

        <CaptureProgress photos={state.photos} activeIndex={capture.activeIndex} />

        <div className={`grid items-start gap-2.5 ${thumbGrid}`}>
          {state.photos.map((photo, i) => (
            <PhotoThumbnail
              key={i}
              index={i}
              photo={photo}
              aspect={slotAspect(template, i)}
              active={capture.activeIndex === i}
              disabled={!ready || isRunning}
              onRetake={retakeOne}
            />
          ))}
        </div>

        {capturedCount > 0 && photoCount > 1 && (
          <div className="-mt-2 flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={retakeAll}
              disabled={!ready || isRunning}
              icon={<RotateCcw className="size-3.5" aria-hidden />}
              className="-ml-3"
            >
              Retake all
            </Button>
            {!isComplete && !isRunning && (
              <span className="text-[12px] text-ink-soft">{photoCount - capturedCount} to go</span>
            )}
          </div>
        )}

        {!isRunning && !isComplete && ready && (
          <p className="-mt-3 hidden text-[12px] text-ink-soft lg:block">
            Tip: press <kbd className="rounded border border-line px-1 font-sans">Space</kbd> to start.
          </p>
        )}
      </aside>
    </div>
  );
}
