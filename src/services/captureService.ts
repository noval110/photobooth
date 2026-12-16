import type { CapturedPhoto } from "../types";
import { canvasToBlob } from "../utils/imageUtils";

function makeId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isVideoReady(video: HTMLVideoElement | null): video is HTMLVideoElement {
  return !!video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth > 0;
}

/**
 * Grabs the current video frame at the camera's native resolution.
 * The live preview is mirrored with CSS for a selfie feel, but the saved
 * photo is NOT mirrored: it shows the scene the way others see it.
 */
export async function captureFrame(video: HTMLVideoElement): Promise<CapturedPhoto> {
  if (!isVideoReady(video)) throw new Error("The camera isn't ready yet.");

  const width = video.videoWidth;
  const height = video.videoHeight;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
  ctx.drawImage(video, 0, 0, width, height);

  const blob = await canvasToBlob(canvas, "image/jpeg", 0.95);
  canvas.width = 0;
  canvas.height = 0;

  return {
    id: makeId(),
    blob,
    url: URL.createObjectURL(blob),
    width,
    height,
    capturedAt: Date.now(),
  };
}
