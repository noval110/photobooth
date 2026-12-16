import { ArrowRight, Images } from "lucide-react";
import { CATEGORY_META } from "../../data/templates";
import type { PhotoTemplate } from "../../types";
import { Button } from "../common/Button";
import { PageContainer } from "../layout/PageContainer";
import { TemplatePreview } from "./TemplatePreview";

type Props = {
  template: PhotoTemplate | null;
  onContinue: () => void;
};

/** Compact sticky bar: what's selected and the way forward. */
export function SelectionBar({ template, onContinue }: Props) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-3 sm:px-4 sm:pb-4">
      <PageContainer className="!px-0">
        <div className="flex items-center gap-3 rounded-[22px] border border-line bg-surface/95 p-2.5 pl-3 shadow-[0_18px_44px_-20px_rgb(36_35_42/0.45)] backdrop-blur-md sm:gap-4 sm:pl-3.5">
          <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl" style={{ backgroundColor: template?.card.stage ?? "var(--color-mist)" }}>
            {template ? (
              <div style={{ aspectRatio: `${template.width} / ${template.height}` }} className={template.width > template.height ? "w-[86%]" : "h-[86%]"}>
                <TemplatePreview template={template} renderWidth={96} className="rounded-[2px]" />
              </div>
            ) : (
              <Images className="size-5 text-ink-muted" aria-hidden />
            )}
          </div>
          <div className="min-w-0 flex-1" aria-live="polite">
            {template ? (
              <>
                <p className="truncate font-display text-[15px] font-bold text-ink">{template.name}</p>
                <p className="truncate text-[12.5px] text-ink-soft">
                  {CATEGORY_META[template.category].label} · {template.photoCount} {template.photoCount === 1 ? "photo" : "photos"}
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-[15px] font-bold text-ink">No theme yet</p>
                <p className="truncate text-[12.5px] text-ink-soft">Pick one to continue</p>
              </>
            )}
          </div>
          <Button size="lg" disabled={!template} onClick={onContinue} iconRight={<ArrowRight className="size-4" aria-hidden />} className="px-5 sm:px-7">
            Continue
          </Button>
        </div>
      </PageContainer>
    </div>
  );
}
