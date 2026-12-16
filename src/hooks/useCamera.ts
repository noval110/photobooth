import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { CameraStatus } from "../context/BoothContext";
import {
  cameraSupport,
  listCameras,
  makeCameraError,
  openCameraStream,
  stopStream,
  toCameraError,
} from "../services/cameraService";
import type { CameraError } from "../types";

const VIDEO_READY_TIMEOUT_MS = 10_000;

/** Resolves once the <video> has real frames and is playing. */
function waitForVideo(video: HTMLVideoElement, isCancelled: () => boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (err?: unknown) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener("loadedmetadata", onMeta);
      if (err) reject(err);
      else resolve();
    };
    const tryPlay = () => {
      video
        .play()
        .then(() => done())
        // play() aborts when srcObject is swapped mid-start; only real failures matter.
        .catch((err) => (isCancelled() ? done() : done(err)));
    };
    const onMeta = () => tryPlay();
    const timer = window.setTimeout(() => done(new Error("Camera timed out")), VIDEO_READY_TIMEOUT_MS);
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA && video.videoWidth > 0) tryPlay();
    else video.addEventListener("loadedmetadata", onMeta);
  });
}

export type UseCameraResult = {
  status: CameraStatus;
  error: CameraError | null;
  devices: MediaDeviceInfo[];
  activeDeviceId: string | null;
  resolution: { width: number; height: number } | null;
  selectDevice: (deviceId: string) => void;
  retry: () => void;
};

/**
 * Owns the webcam MediaStream for a <video> element.
 * - Opens exactly one stream at a time (requests are serialised, stale ones are dropped).
 * - Stops the previous stream's tracks before switching cameras.
 * - Stops every track on unmount, so leaving the Camera Studio turns the camera light off.
 */
export function useCamera(videoRef: RefObject<HTMLVideoElement | null>): UseCameraResult {
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<CameraError | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [requestedDeviceId, setRequestedDeviceId] = useState<string | null>(null);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [resolution, setResolution] = useState<{ width: number; height: number } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  /** Chain that serialises getUserMedia calls; some webcams fail if opened twice at once. */
  const openChain = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const unsupported = cameraSupport();
    if (unsupported) {
      setError(unsupported);
      setStatus("error");
      return;
    }

    let cancelled = false;
    const isCancelled = () => cancelled;
    setStatus("requesting");
    setError(null);

    const open = async () => {
      // StrictMode / fast camera switching: skip requests that are already obsolete.
      if (cancelled) return;
      let stream: MediaStream | null = null;
      try {
        stream = await openCameraStream(requestedDeviceId);
        if (cancelled) {
          stopStream(stream);
          return;
        }
        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        const thisStream = stream;
        track?.addEventListener("ended", () => {
          if (streamRef.current !== thisStream) return;
          setError(makeCameraError("disconnected"));
          setStatus("error");
        });

        const video = videoRef.current;
        if (!video) throw new Error("Video element missing");
        video.srcObject = stream;
        await waitForVideo(video, isCancelled);
        if (cancelled) return;

        setResolution({ width: video.videoWidth, height: video.videoHeight });
        setActiveDeviceId(track?.getSettings().deviceId ?? null);
        setStatus("ready");
        // Labels are only exposed after permission is granted, so list devices now.
        listCameras()
          .then((list) => !cancelled && setDevices(list))
          .catch(() => undefined);
      } catch (err) {
        if (cancelled) return;
        stopStream(stream);
        if (streamRef.current === stream) streamRef.current = null;
        setError(toCameraError(err));
        setStatus("error");
      }
    };

    const run = openChain.current.then(open);
    openChain.current = run.catch(() => undefined);

    return () => {
      cancelled = true;
      // Stop the old tracks before any new stream is requested.
      stopStream(streamRef.current);
      streamRef.current = null;
      const video = videoRef.current;
      if (video) {
        video.pause();
        video.srcObject = null;
      }
    };
  }, [requestedDeviceId, attempt, videoRef]);

  // Keep the camera list fresh when webcams are plugged in or removed.
  useEffect(() => {
    const media = navigator.mediaDevices;
    if (!media?.addEventListener) return;
    const onChange = () => {
      listCameras()
        .then(setDevices)
        .catch(() => undefined);
    };
    media.addEventListener("devicechange", onChange);
    return () => media.removeEventListener("devicechange", onChange);
  }, []);

  const selectDevice = useCallback(
    (deviceId: string) => {
      if (deviceId === activeDeviceId && status === "ready") return;
      setRequestedDeviceId(deviceId);
      setAttempt((a) => a + 1);
    },
    [activeDeviceId, status],
  );

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return { status, error, devices, activeDeviceId, resolution, selectDevice, retry };
}
