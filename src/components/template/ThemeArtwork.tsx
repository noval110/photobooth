import { useState } from "react";
import { getTemplateArtwork } from "../../data/templateAssets";
import type { PhotoTemplate } from "../../types";
import { TemplatePreview } from "./TemplatePreview";

type Props = {
  template: PhotoTemplate;
  renderWidth?: number;
  className?: string;
};

/**
 * A theme's preview artwork: the registered local image when one exists
 * (e.g. licensed art), otherwise the theme rendered live by the Canvas renderer.
 * A missing or broken image falls back to the render, never a broken icon.
 */
export function ThemeArtwork({ template, renderWidth, className = "" }: Props) {
  const src = getTemplateArtwork(template.id);
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`${template.name} theme artwork`}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`block h-auto w-full ${className}`}
        style={{ aspectRatio: `${template.width} / ${template.height}` }}
      />
    );
  }
  return <TemplatePreview template={template} renderWidth={renderWidth} className={className} />;
}
