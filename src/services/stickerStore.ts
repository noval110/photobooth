import { useEffect, useState, useSyncExternalStore } from "react";
import { getBuiltinSticker } from "../data/stickers";
import type { PlacedSticker, StickerAsset } from "../types";

/**
 * Runtime sticker state that lives outside React state:
 *  - user uploads (object URLs, in memory only — never stored or sent anywhere)
 *  - decoded images, so the synchronous Canvas renderer can draw them
 */

// ---------------------------------------------------------------------------
// Uploads
// ---------------------------------------------------------------------------

export const UPLOAD_TYPES = ["image/png", "image/webp", "image/jpeg", "image/gif", "image/avif"];
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_UPLOAD_EDGE = 1600;

let uploads: StickerAsset[] = [];
const uploadListeners = new Set<() => void>();
const emitUploads = () => uploadListeners.forEach((l) => l());

export function getUploads() {
  return uploads;
}

export function useUploads() {
  return useSyncExternalStore(
    (cb) => {
      uploadListeners.add(cb);
      return () => uploadListeners.delete(cb);
    },
    getUploads,
    getUploads,
  );
}

export function getStickerAsset(id: string): StickerAsset | undefined {
  return getBuiltinSticker(id) ?? uploads.find((u) => u.id === id);
}

export function newStickerUid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export class UploadError extends Error {}

/** Turns a user's image file into a sticker asset. Large images are scaled down (alpha kept). */
export async function addUpload(file: File): Promise<StickerAsset> {
  if (!UPLOAD_TYPES.includes(file.type)) throw new UploadError(`${file.name} isn't a PNG, WebP, JPEG, GIF or AVIF image.`);
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError(`${file.name} is larger than 15 MB.`);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UploadError(`${file.name} couldn't be opened as an image.`);
  }
  let { width, height } = bitmap;
  let blob: Blob = file;
  const longest = Math.max(width, height);
  if (longest > MAX_UPLOAD_EDGE) {
    const k = MAX_UPLOAD_EDGE / longest;
    width = Math.round(width * k);
    height = Math.round(height * k);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new UploadError("Canvas isn't available in this browser.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);
    blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new UploadError("Couldn't process the image."))), "image/png"));
  }
  bitmap.close();

  const name = file.name.replace(/\.[^.]+$/, "").trim().slice(0, 28) || "My character";
  const asset: StickerAsset = {
    id: `upload-${newStickerUid()}`,
    collection: "uploads",
    character: "upload",
    pose: name,
    src: URL.createObjectURL(blob),
    width,
    height,
  };
  uploads = [...uploads, asset];
  emitUploads();
  return asset;
}

export function removeUpload(id: string) {
  const asset = uploads.find((u) => u.id === id);
  if (!asset) return;
  uploads = uploads.filter((u) => u.id !== id);
  images.delete(asset.src);
  URL.revokeObjectURL(asset.src);
  emitUploads();
}

// ---------------------------------------------------------------------------
// Decoded images
// ---------------------------------------------------------------------------

type Entry = { img: HTMLImageElement; ready: boolean; promise: Promise<HTMLImageElement | null> };
const images = new Map<string, Entry>();
const imageListeners = new Set<() => void>();
let imageVersion = 0;

export function loadStickerImage(src: string): Promise<HTMLImageElement | null> {
  const cached = images.get(src);
  if (cached) return cached.promise;
  const img = new Image();
  img.decoding = "async";
  const entry: Entry = { img, ready: false, promise: Promise.resolve(null) };
  entry.promise = new Promise((resolve) => {
    img.onload = () => {
      // decode() makes sure embedded fonts/gradients are ready before the first draw.
      img
        .decode()
        .catch(() => undefined)
        .finally(() => {
          entry.ready = true;
          imageVersion++;
          imageListeners.forEach((l) => l());
          resolve(img);
        });
    };
    img.onerror = () => resolve(null);
  });
  img.src = src;
  images.set(src, entry);
  return entry.promise;
}

/** The decoded image for a sticker, or null if it isn't ready (the renderer skips it). */
export function getStickerImage(assetId: string) {
  const asset = getStickerAsset(assetId);
  if (!asset) return null;
  const entry = images.get(asset.src);
  return entry?.ready ? { asset, img: entry.img } : null;
}

export async function preloadStickers(stickers: PlacedSticker[]) {
  await Promise.all(
    stickers.map((s) => {
      const asset = getStickerAsset(s.assetId);
      return asset ? loadStickerImage(asset.src) : null;
    }),
  );
}

/** Starts loading the images for these stickers and re-renders when any of them is ready. */
export function useStickerImages(stickers: PlacedSticker[]) {
  const [version, setVersion] = useState(imageVersion);
  useEffect(() => {
    const listener = () => setVersion(imageVersion);
    imageListeners.add(listener);
    return () => {
      imageListeners.delete(listener);
    };
  }, []);
  useEffect(() => {
    void preloadStickers(stickers);
  }, [stickers]);
  return version;
}
