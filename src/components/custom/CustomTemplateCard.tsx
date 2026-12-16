import { useState } from "react";
import { Check, ImageUp, PencilRuler, RefreshCcw, Trash2, Upload } from "lucide-react";
import { MODE_LABEL } from "../../data/customTemplate";
import type { CustomTemplateConfig, PhotoTemplate } from "../../types";
import { Button, LinkButton } from "../common/Button";
import { TemplatePreview } from "../template/TemplatePreview";

type Props = {
  /** The saved custom template, when its design is in memory. */
  template: PhotoTemplate | null;
  /** Saved slot layout whose image was cleared by a reload. */
  lost: CustomTemplateConfig | null;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const SURFACE = "bg-[linear-gradient(115deg,#FBE5EA_0%,#F3F0F7_48%,#E4DDF3_100%)]";

function Eyebrow() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] text-white uppercase">
      <Upload className="size-3" aria-hidden />
      Your own template
    </span>
  );
}

/** Illustration: a frame with see-through holes, mid-upload. */
function UploadArt() {
  return (
    <div aria-hidden className="relative mx-auto hidden h-[176px] w-[236px] shrink-0 sm:block">
      <div className="absolute top-[22px] right-[14px] h-[132px] w-[96px] rotate-[8deg] rounded-[6px] bg-[#594A83] p-2 shadow-print">
        <div className="flex h-full flex-col gap-1.5">
          <div className="flex-1 rounded-[3px] bg-[radial-gradient(circle_at_50%_40%,#F3B8C6_0_22%,#FBE5EA_23%)]" />
          <div className="flex-1 rounded-[3px] bg-[radial-gradient(circle_at_50%_40%,#C9BCEB_0_22%,#E4DDF3_23%)]" />
        </div>
      </div>
      <div className="absolute top-[4px] left-[18px] h-[164px] w-[112px] -rotate-[6deg] rounded-[6px] bg-white p-2 shadow-print">
        <div className="flex h-full flex-col gap-1.5">
          <div className="bg-checker flex-1 rounded-[3px] outline-2 -outline-offset-2 outline-[#8875C7] outline-dashed" />
          <div className="bg-checker flex-1 rounded-[3px] outline-2 -outline-offset-2 outline-[#8875C7] outline-dashed" />
          <div className="mx-auto h-2.5 w-14 rounded-full bg-[#F3B8C6]" />
        </div>
      </div>
      <span className="absolute right-[2px] bottom-[6px] flex size-12 items-center justify-center rounded-2xl bg-ink text-white shadow-lift">
        <ImageUp className="size-6" />
      </span>
      <span className="absolute top-0 right-[54px] rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-plum shadow-sm">.PNG</span>
    </div>
  );
}

/** Entry point to the custom template flow, shown above the theme gallery. */
export function CustomTemplateCard({ template, lost, selected, onSelect, onRemove }: Props) {
  const [confirming, setConfirming] = useState(false);

  const removeControls = confirming ? (
    <span className="inline-flex items-center gap-2">
      <Button variant="secondary" size="sm" onClick={onRemove} className="border-danger/40 text-danger hover:border-danger hover:bg-danger/8" icon={<Trash2 className="size-3.5" aria-hidden />}>
        Remove design
      </Button>
      <button type="button" onClick={() => setConfirming(false)} className="text-[12.5px] font-semibold text-ink-soft underline underline-offset-2 hover:text-ink">
        Keep
      </button>
    </span>
  ) : (
    <Button variant="ghost" size="sm" onClick={() => setConfirming(true)} icon={<Trash2 className="size-3.5" aria-hidden />}>
      Remove
    </Button>
  );

  // ----------------------------------------------------------- Saved design
  if (template) {
    const wide = template.width > template.height;
    return (
      <section
        aria-labelledby="custom-template-heading"
        data-custom-card="saved"
        className={`rounded-[28px] border-2 p-4 transition-[border-color,box-shadow] sm:p-5 ${SURFACE} ${
          selected ? "border-plum shadow-[0_0_0_4px_rgb(89_74_131/0.14)]" : "border-dashed border-lavender/50"
        }`}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-[200px] w-full shrink-0 items-center justify-center rounded-[20px] bg-white/55 sm:h-[188px] sm:w-[220px]">
            <div style={{ aspectRatio: `${template.width} / ${template.height}` }} className={wide ? "w-[86%]" : "h-[86%]"}>
              <TemplatePreview template={template} renderWidth={wide ? 400 : 320} className="rounded-[3px] shadow-print" />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Eyebrow />
              {selected && (
                <span className="inline-flex items-center gap-1 rounded-full bg-plum px-2.5 py-1 text-[11px] font-bold text-white">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                  Selected
                </span>
              )}
            </div>
            <h2 id="custom-template-heading" className="mt-2.5 truncate text-[24px] leading-tight font-extrabold tracking-[-0.03em]">
              {template.name}
            </h2>
            <p className="mt-1 text-[13.5px] text-ink-soft tabular-nums">
              {plural(template.photoCount, "photo", "photos")} · {template.design ? MODE_LABEL[template.design.mode] : ""} · {template.width} × {template.height} px
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                size="md"
                aria-pressed={selected}
                onClick={onSelect}
                variant={selected ? "secondary" : "primary"}
                icon={selected ? <Check className="size-4" aria-hidden /> : undefined}
              >
                {selected ? "Selected" : "Use this design"}
              </Button>
              <LinkButton to="/custom?step=slots" variant="secondary" icon={<PencilRuler className="size-4" aria-hidden />}>
                Edit slots
              </LinkButton>
              <LinkButton to="/custom" variant="ghost" icon={<ImageUp className="size-4" aria-hidden />}>
                New design
              </LinkButton>
              {removeControls}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ----------------------------------------- Design cleared by a page reload
  if (lost) {
    return (
      <section aria-labelledby="custom-template-heading" data-custom-card="lost" className={`rounded-[28px] border-2 border-dashed border-lavender/50 p-6 sm:p-7 ${SURFACE}`}>
        <Eyebrow />
        <h2 id="custom-template-heading" className="mt-3 text-[22px] leading-tight font-extrabold tracking-[-0.03em]">
          Upload “{lost.name}” again
        </h2>
        <p className="mt-1.5 max-w-xl text-[14px] leading-relaxed text-ink-soft">
          Refreshing the page cleared your design, because uploads are never stored. Your {plural(lost.slots.length, "photo slot is", "photo slots are")}{" "}
          saved: upload the same file to pick up where you left off.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <LinkButton to="/custom" icon={<RefreshCcw className="size-4" aria-hidden />}>
            Upload again
          </LinkButton>
          {removeControls}
        </div>
      </section>
    );
  }

  // ------------------------------------------------------------ First visit
  return (
    <section
      aria-labelledby="custom-template-heading"
      data-custom-card="empty"
      className={`relative overflow-hidden rounded-[28px] border-2 border-dashed border-lavender/50 p-6 sm:p-8 ${SURFACE}`}
    >
      <div className="flex items-center justify-between gap-8">
        <div className="max-w-xl">
          <Eyebrow />
          <h2 id="custom-template-heading" className="mt-3 text-[26px] leading-[1.05] font-extrabold tracking-[-0.035em] sm:text-[32px]">
            Bring your own design.
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
            Made a photobooth frame in Canva? Upload it, mark where the photos go, and shoot with it. Transparent PNG holes are found
            automatically.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <LinkButton to="/custom" size="lg" icon={<ImageUp className="size-[18px]" aria-hidden />}>
              Upload Your Design
            </LinkButton>
            <span className="text-[12.5px] text-ink-soft">PNG, JPG or WebP · up to 10 MB · 1–4 photos</span>
          </div>
        </div>
        <UploadArt />
      </div>
    </section>
  );
}
