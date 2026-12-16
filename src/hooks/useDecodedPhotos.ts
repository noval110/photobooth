import { useEffect, useState } from "react";
import type { CapturedPhoto } from "../types";
import { decodePhoto } from "../utils/imageUtils";

type Decoded = { sources: (CanvasImageSource | null)[]; ready: boolean; error: string | null };

/** Decodes captured Blobs into drawable images (cached per Blob) for the canvas renderer. */
export function useDecodedPhotos(photos: (CapturedPhoto | null)[]): Decoded {
  const [state, setState] = useState<Decoded>({ sources: photos.map(() => null), ready: false, error: null });

  useEffect(() => {
    let alive = true;
    Promise.all(photos.map((p) => (p ? decodePhoto(p.blob) : Promise.resolve(null))))
      .then((sources) => alive && setState({ sources, ready: true, error: null }))
      .catch(() => alive && setState((s) => ({ ...s, ready: false, error: "We couldn't read your photos. Please retake them." })));
    return () => {
      alive = false;
    };
  }, [photos]);

  return state;
}
