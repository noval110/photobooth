import type { CameraError, CameraErrorKind } from "../types";

const ERROR_COPY: Record<CameraErrorKind, Omit<CameraError, "kind">> = {
  unsupported: {
    title: "This browser can't use a webcam",
    message: "Open AngelicaStudio in a recent version of Chrome or Edge to use the photobooth.",
  },
  "insecure-context": {
    title: "Camera needs a secure connection",
    message: "Browsers only allow webcam access on HTTPS or localhost. Open the secure version of this page.",
  },
  "permission-denied": {
    title: "Camera access is blocked",
    message:
      "Click the camera icon in your browser's address bar, choose Allow, then try again. Your photos never leave this device.",
  },
  "not-found": {
    title: "No camera found",
    message: "Connect a webcam, or check that your laptop camera isn't switched off, then try again.",
  },
  "in-use": {
    title: "Your camera is busy",
    message: "Another app (like Zoom, Teams or OBS) may be using it. Close that app and try again.",
  },
  disconnected: {
    title: "The camera disconnected",
    message: "The video signal stopped. Reconnect your camera and try again.",
  },
  unknown: {
    title: "We couldn't start your camera",
    message: "Something went wrong while starting the camera. Try again, or pick another camera.",
  },
};

export function makeCameraError(kind: CameraErrorKind): CameraError {
  return { kind, ...ERROR_COPY[kind] };
}

export function cameraSupport(): CameraError | null {
  if (typeof window !== "undefined" && !window.isSecureContext) return makeCameraError("insecure-context");
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return makeCameraError("unsupported");
  }
  return null;
}

/** Maps a getUserMedia DOMException to a user-facing error. */
export function toCameraError(err: unknown): CameraError {
  const name = err instanceof DOMException || err instanceof Error ? err.name : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return makeCameraError("permission-denied");
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return makeCameraError("not-found");
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return makeCameraError("in-use");
    default:
      return makeCameraError("unknown");
  }
}

function constraintsFor(deviceId: string | null): MediaStreamConstraints {
  return {
    audio: false,
    video: {
      ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" }),
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      frameRate: { ideal: 30 },
    },
  };
}

const REOPEN_RETRY_MS = 450;

async function requestStream(deviceId: string | null): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia(constraintsFor(deviceId));
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") {
      return navigator.mediaDevices.getUserMedia({
        audio: false,
        video: deviceId ? { deviceId: { exact: deviceId } } : true,
      });
    }
    throw err;
  }
}

/**
 * Opens a camera stream.
 * - If the ideal HD constraints can't be satisfied, falls back to the bare minimum.
 * - Webcams often report "not found"/"busy" for a moment right after another stream
 *   released them (e.g. coming back to the studio), so those errors get one retry.
 */
export async function openCameraStream(deviceId: string | null): Promise<MediaStream> {
  try {
    return await requestStream(deviceId);
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "NotFoundError" || name === "NotReadableError" || name === "AbortError") {
      await new Promise((resolve) => window.setTimeout(resolve, REOPEN_RETRY_MS));
      return requestStream(deviceId);
    }
    throw err;
  }
}

export function stopStream(stream: MediaStream | null | undefined) {
  stream?.getTracks().forEach((track) => track.stop());
}

export async function listCameras(): Promise<MediaDeviceInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((d) => d.kind === "videoinput");
}

export function cameraLabel(device: MediaDeviceInfo, index: number) {
  // Labels are empty until permission is granted; strip USB vendor ids like "(046d:0825)".
  const label = device.label.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, "").trim();
  return label || `Camera ${index + 1}`;
}
