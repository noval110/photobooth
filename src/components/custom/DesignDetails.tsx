import { useId, useRef, useState, type ReactNode } from "react";
import { CircleAlert, Eye, Layers, RefreshCw, Ruler, Trash2 } from "lucide-react";
import { DESIGN_ACCEPT, LOW_RES_EDGE, type DesignImage } from "../../services/customTemplateStore";
import { formatBytes } from "../../utils/imageUtils";
import { Button } from "../common/Button";

type Props = {
  image: DesignImage;
  busy: boolean;
  onReplace: (file: File) => void;
  onRemove: () => void;
  /** Removing also deletes the template already in use, so ask first. */
  confirmRemove: boolean;
};

/** The uploaded design: preview, facts we detected, and replace/remove. */
export function DesignDetails({ image, busy, onReplace, onRemove, confirmRemove }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);
  const titleId = useId();
  const scaled = image.width !== image.originalWidth;
  const lowRes = Math.min(image.width, image.height) < LOW_RES_EDGE;

  return (
    <section aria-labelledby={titleId} className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-soft">
      <div className="bg-stage flex items-center justify-center p-5 sm:p-8">
        <div className="relative max-h-[min(52dvh,520px)] overflow-hidden rounded-[4px] shadow-print" style={{ aspectRatio: `${image.width} / ${image.height}` }}>
          <img
            src={image.url}
            alt={`Your uploaded design, ${image.fileName}`}
            className={`block h-full max-h-[min(52dvh,520px)] w-auto max-w-full object-contain ${image.transparent ? "bg-checker" : "bg-white"}`}
            draggable={false}
          />
        </div>
      </div>
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-[17px] font-bold" title={image.fileName}>
              {image.fileName}
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-soft tabular-nums" data-design-info>
              {image.format} · {image.width} × {image.height} px · {formatBytes(image.fileSize)}
            </p>
          </div>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="file"
              accept={DESIGN_ACCEPT}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                if (file) onReplace(file);
              }}
            />
            <Button variant="secondary" size="sm" loading={busy} onClick={() => inputRef.current?.click()} icon={<RefreshCw className="size-3.5" aria-hidden />}>
              Replace
            </Button>
            {confirming ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={onRemove}
                className="border-danger/40 text-danger hover:border-danger hover:bg-danger/8"
                icon={<Trash2 className="size-3.5" aria-hidden />}
              >
                Remove template
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => (confirmRemove ? setConfirming(true) : onRemove())}
                icon={<Trash2 className="size-3.5" aria-hidden />}
              >
                Remove
              </Button>
            )}
          </div>
        </div>
        {confirming && (
          <p role="alert" className="-mt-1 text-[12.5px] text-ink-soft">
            This design is in use. Removing it also removes it from your templates.{" "}
            <button type="button" className="font-semibold text-plum underline underline-offset-2" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </p>
        )}

        <ul className="grid gap-2 text-[13px] sm:grid-cols-2">
          <Fact icon={<Layers className="size-4" />} title={image.transparent ? "Transparent areas found" : "Solid design"}>
            {image.transparent
              ? `${Math.round(image.transparentRatio * 100)}% of the design is see-through.`
              : image.format === "JPG"
                ? "JPGs have no transparency, so photos go on top of it."
                : "No see-through areas, so photos go on top of it."}
          </Fact>
          <Fact icon={<Eye className="size-4" />} title={image.holeCount ? `${Math.min(4, image.holeCount)} photo ${image.holeCount === 1 ? "area" : "areas"} detected` : "Place photos yourself"}>
            {image.holeCount > 4
              ? `We found ${image.holeCount} holes and used the 4 largest. Templates take up to 4 photos.`
              : image.holeCount
                ? "We put a photo slot in each hole. You can fine-tune them next."
                : "Next, draw where each photo goes."}
          </Fact>
          <Fact icon={<Ruler className="size-4" />} title={`Exports at ${image.width} × ${image.height} px`}>
            {scaled ? `Scaled down from ${image.originalWidth} × ${image.originalHeight} px to keep exports fast.` : "The size of your design."}
          </Fact>
          {lowRes && (
            <Fact icon={<CircleAlert className="size-4" />} title="Low resolution" tone="warning">
              Under {LOW_RES_EDGE} px on the short side. Prints may look soft; 1080 px or more is ideal.
            </Fact>
          )}
        </ul>
      </div>
    </section>
  );
}

function Fact({ icon, title, children, tone }: { icon: ReactNode; title: string; children: ReactNode; tone?: "warning" }) {
  return (
    <li className={`flex gap-2.5 rounded-xl px-3 py-2.5 ${tone === "warning" ? "bg-warning/12" : "bg-mist"}`}>
      <span aria-hidden className={`mt-0.5 shrink-0 ${tone === "warning" ? "text-warning" : "text-plum"}`}>
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block leading-snug text-ink-soft">{children}</span>
      </span>
    </li>
  );
}
