import { useMemo } from "react";
import { defaultEditorSettings } from "../../context/BoothContext";
import type { PhotoTemplate } from "../../types";
import { getPlaceholderPhotos } from "../../utils/placeholders";
import { CompositionCanvas } from "../common/CompositionCanvas";

type Props = {
  template: PhotoTemplate;
  renderWidth?: number;
  className?: string;
};

/** Renders a theme with illustrated portraits, using the same renderer as real exports. */
export function TemplatePreview({ template, renderWidth = 360, className = "" }: Props) {
  const photos = useMemo(() => getPlaceholderPhotos(template.preview?.people), [template]);
  const settings = useMemo(() => {
    const s = defaultEditorSettings(template);
    return { ...s, filter: template.preview?.filter ?? s.filter };
  }, [template]);

  return (
    <CompositionCanvas
      template={template}
      photos={photos}
      settings={settings}
      renderWidth={renderWidth}
      label={`${template.name} template preview`}
      className={className}
    />
  );
}
