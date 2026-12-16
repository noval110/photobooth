import { useEffect, useMemo, useRef, useState } from "react";
import { drawStickers, ensureFontsLoaded, outputSize, renderComposition } from "../../services/canvasService";
import { useStickerImages } from "../../services/stickerStore";
import type { EditorSettings, PhotoTemplate, PlacedSticker } from "../../types";

type Props = {
  template: PhotoTemplate;
  photos: (CanvasImageSource | null)[];
  settings: EditorSettings;
  /** Output width in device pixels. Height follows the template ratio. */
  renderWidth: number;
  label: string;
  className?: string;
  onRendered?: () => void;
  /**
   * Editor mode: the composition without stickers is cached, so moving a sticker
   * only re-composites cached base + stickers instead of re-rendering photos.
   */
  layered?: boolean;
};

const NO_STICKERS: PlacedSticker[] = [];

/**
 * Draws a template with the real canvas renderer. Used for gallery previews
 * and the editor's live preview, so what you see is exactly what you export.
 */
export function CompositionCanvas({ template, photos, settings, renderWidth, label, className = "", onRendered, layered = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [baseVersion, setBaseVersion] = useState(0);
  const onRenderedRef = useRef(onRendered);
  useEffect(() => {
    onRenderedRef.current = onRendered;
  }, [onRendered]);

  const stickers = settings.stickers ?? NO_STICKERS;
  const imagesVersion = useStickerImages(stickers);

  const fontKey = `${template.id}:${settings.text.font}`;
  useEffect(() => {
    let alive = true;
    setFontsReady(false);
    ensureFontsLoaded(template, settings).finally(() => alive && setFontsReady(true));
    return () => {
      alive = false;
    };
    // Only refetch when the set of fonts can change.
  }, [fontKey]);

  // Everything except stickers: changes only when filter/background/text change.
  const baseSettings = useMemo<EditorSettings>(
    () => ({ filter: settings.filter, background: settings.background, text: settings.text, stickers: NO_STICKERS }),
    [settings.filter, settings.background, settings.text],
  );

  // Single-pass mode (gallery cards, small previews).
  useEffect(() => {
    if (layered) return;
    const canvas = canvasRef.current;
    if (!canvas || renderWidth <= 0) return;
    // Batch rapid changes (typing, swatch scrubbing) into one paint per frame.
    const frame = requestAnimationFrame(() => {
      renderComposition(canvas, { template, photos, settings }, { scale: renderWidth / template.width });
      if (fontsReady) onRenderedRef.current?.();
    });
    return () => cancelAnimationFrame(frame);
  }, [layered, template, photos, settings, renderWidth, fontsReady, imagesVersion]);

  // Layered mode, pass 1: the base composition into an offscreen canvas.
  useEffect(() => {
    if (!layered || renderWidth <= 0) return;
    const frame = requestAnimationFrame(() => {
      baseRef.current ??= document.createElement("canvas");
      renderComposition(baseRef.current, { template, photos, settings: baseSettings }, { scale: renderWidth / template.width });
      setBaseVersion((v) => v + 1);
    });
    return () => cancelAnimationFrame(frame);
  }, [layered, template, photos, baseSettings, renderWidth, fontsReady]);

  // Layered mode, pass 2: cached base + stickers.
  useEffect(() => {
    if (!layered) return;
    const canvas = canvasRef.current;
    const base = baseRef.current;
    if (!canvas || !base || baseVersion === 0) return;
    const frame = requestAnimationFrame(() => {
      const size = outputSize(template, renderWidth / template.width);
      if (canvas.width !== size.width) canvas.width = size.width;
      if (canvas.height !== size.height) canvas.height = size.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
      ctx.imageSmoothingQuality = "high";
      ctx.scale(canvas.width / template.width, canvas.height / template.height);
      drawStickers(ctx, template, stickers);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (fontsReady) onRenderedRef.current?.();
    });
    return () => cancelAnimationFrame(frame);
  }, [layered, baseVersion, stickers, imagesVersion, template, renderWidth, fontsReady]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className={`block h-auto w-full ${className}`}
      style={{ aspectRatio: `${template.width} / ${template.height}` }}
    />
  );
}
