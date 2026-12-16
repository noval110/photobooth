import type { ReactNode, RefObject } from "react";
import type { CameraStatus } from "../../context/BoothContext";
import type { CameraError } from "../../types";
import { CountdownOverlay } from "./CountdownOverlay";
import { PermissionState } from "./PermissionState";

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  error: CameraError | null;
  resolution: { width: number; height: number } | null;
  /** Width / height of the photo slot, used for the framing guide. */
  slotAspect: number;
  remaining: number | null;
  photoNumber: number | null;
  photoTotal: number;
  between: boolean;
  flashKey: number;
  onRetry: () => void;
  topRight?: ReactNode;
};

const STATUS_COPY: Record<CameraStatus, { label: string; dot: string }> = {
  idle: { label: "Starting", dot: "bg-white/60" },
  requesting: { label: "Connecting", dot: "bg-warning" },
  ready: { label: "Live", dot: "bg-[#5BD6A0]" },
  error: { label: "Camera off", dot: "bg-danger" },
};

export function CameraPreview({
  videoRef,
  status,
  error,
  resolution,
  slotAspect,
  remaining,
  photoNumber,
  photoTotal,
  between,
  flashKey,
  onRetry,
  topRight,
}: Props) {
  const videoAspect = resolution ? resolution.width / resolution.height : 16 / 9;
  // The renderer crops photos to the slot ratio (center "cover"); show exactly that area.
  const guide =
    slotAspect < videoAspect
      ? { width: `${(slotAspect / videoAspect) * 100}%`, height: "100%" }
      : { width: "100%", height: `${(videoAspect / slotAspect) * 100}%` };
  const ready = status === "ready";
  const statusCopy = STATUS_COPY[status];

  return (
    <div
      className="relative w-full overflow-hidden rounded-[24px] bg-black shadow-[0_30px_80px_-40px_rgb(110_91_176/0.6)] ring-1 ring-white/10"
      // Before the stream is live, use a taller box so permission/error copy fits on phones.
      style={{ aspectRatio: ready ? `${videoAspect}` : "4 / 3" }}
    >
      {/* Always mounted so the stream can attach before the first frame. */}
      <video
        ref={videoRef}
        className={`absolute inset-0 size-full -scale-x-100 object-cover transition-opacity duration-300 ${
          ready ? "opacity-100" : "opacity-0"
        }`}
        playsInline
        muted
        autoPlay
        aria-label="Live camera preview (mirrored)"
      />

      {ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
          <div
            className="rounded-[6px] outline-1 outline-white/70 shadow-[0_0_0_9999px_rgb(23_22_27/0.42)]"
            style={guide}
          />
        </div>
      )}

      {ready && (
        <CountdownOverlay remaining={remaining} photoNumber={photoNumber} total={photoTotal} between={between} />
      )}

      {flashKey > 0 && (
        <div key={flashKey} className="pointer-events-none absolute inset-0 animate-flash bg-white" aria-hidden />
      )}

      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          {status === "error" && error ? (
            <PermissionState variant="error" error={error} onRetry={onRetry} />
          ) : (
            <PermissionState variant="pending" />
          )}
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 text-[12px] font-semibold text-white backdrop-blur-sm">
          <span className={`size-2 rounded-full ${statusCopy.dot}`} aria-hidden />
          {statusCopy.label}
          {ready && resolution && (
            <span className="font-normal text-white/60 tabular-nums">
              {resolution.width}×{resolution.height}
            </span>
          )}
        </span>
        <div className="pointer-events-auto">{topRight}</div>
      </div>
    </div>
  );
}
