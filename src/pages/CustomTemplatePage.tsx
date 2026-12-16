import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CircleAlert,
  CircleCheck,
  Images,
  Info,
  Layers,
  RefreshCcw,
  Ruler,
  ShieldCheck,
  Shuffle,
  Sparkles,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/common/Button";
import { useToast } from "../components/common/Toast";
import { DesignDetails } from "../components/custom/DesignDetails";
import { DesignDropzone } from "../components/custom/DesignDropzone";
import { SETUP_STEPS, SetupSteps, type SetupStepId } from "../components/custom/SetupSteps";
import { SlotCanvas, type RectTarget } from "../components/custom/SlotCanvas";
import { SlotPanel } from "../components/custom/SlotPanel";
import { PhotoCanvasPreview } from "../components/editor/PhotoCanvasPreview";
import { FlowHeader } from "../components/layout/FlowHeader";
import { PageContainer } from "../components/layout/PageContainer";
import { defaultEditorSettings, useBooth, useWorkflowStep } from "../context/BoothContext";
import {
  arrangedSlots,
  buildCustomTemplate,
  CUSTOM_TEMPLATE_ID,
  DEFAULT_AREA,
  DEFAULT_GAP,
  initialSlots,
  isArranged,
  MODE_LABEL,
  NAME_MAX_LENGTH,
  nameFromFile,
  slotIssues,
} from "../data/customTemplate";
import { useDecodedPhotos } from "../hooks/useDecodedPhotos";
import { hasTransparentOutput } from "../services/canvasService";
import { DesignError, designVisibility, getDesignImage, importDesign, releaseDesign, type DesignImage } from "../services/customTemplateStore";
import type { CustomTemplateConfig, EditorSettings, NormalizedRect } from "../types";
import { getPlaceholderPhotos, PORTRAIT_COUNT } from "../utils/placeholders";

const COPY: Record<SetupStepId, { title: string; body: string }> = {
  upload: {
    title: "Upload your design.",
    body: "Bring a frame or background you made in Canva, Figma or Photoshop. It never leaves this device.",
  },
  slots: {
    title: "Place your photos.",
    body: "Drag the boxes to mark where each photo goes, and drag a handle to resize. Photos are cropped to fill each box.",
  },
  preview: {
    title: "Check the result.",
    body: "This is drawn by the same renderer that makes your download. Sample faces are swapped for your photos once you shoot.",
  },
  use: {
    title: "Ready when you are.",
    body: "Name your template and head to the Camera Studio.",
  },
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const sameShape = (a: { width: number; height: number }, b: { width: number; height: number }) =>
  Math.abs(a.width / a.height - b.width / b.height) < 0.01;

export function CustomTemplatePage() {
  useWorkflowStep("template");
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { state, setCustomDraft, saveCustomTemplate, removeCustomTemplate } = useBooth();
  const draft = state.custom.draft;
  const saved = state.custom.saved;
  const image = getDesignImage(draft?.imageId);
  const hasDesign = !!(draft && image);

  // ------------------------------------------------------------- Steps
  const [params, setParams] = useSearchParams();
  const requested = SETUP_STEPS.find((s) => s.id === params.get("step"))?.id ?? "upload";
  const reachable = useCallback((id: SetupStepId) => id === "upload" || hasDesign, [hasDesign]);
  const step: SetupStepId = reachable(requested) ? requested : "upload";
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);
  const goTo = (id: SetupStepId) => {
    if (!reachable(id)) return;
    setParams(id === "upload" ? {} : { step: id });
  };
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    // A new stage is like a new page: start at the top and move focus to its heading.
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  // ------------------------------------------------------- Announcements
  const [announcement, setAnnouncement] = useState("");
  const announce = useCallback((message: string) => {
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(message));
  }, []);

  // ------------------------------------------------------------- Upload
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const importToken = useRef(0);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const onFile = useCallback(
    async (file: File, note?: string) => {
      const token = ++importToken.current;
      setImporting(true);
      setError(null);
      setNotice(null);
      let imported: DesignImage | null = null;
      try {
        imported = await importDesign(file);
        if (token !== importToken.current) {
          // A newer upload started meanwhile; this one is no longer wanted.
          releaseDesign(imported.id);
          return;
        }
        const prev = draftRef.current;
        const fresh = initialSlots(imported.width, imported.height, imported.holes);
        // After a refresh the same file comes back: keep the slot layout. Same-shaped
        // replacements without holes keep it too (e.g. a fixed typo in the design).
        const restoring = !!prev && !prev.imageId && sameShape(prev, imported);
        const keepSlots = !!prev && sameShape(prev, imported) && (restoring || imported.holes.length === 0);
        const mode = imported.transparent ? "frame" : "background";
        const next: CustomTemplateConfig = {
          imageId: imported.id,
          name: restoring || keepSlots ? prev!.name : nameFromFile(file.name),
          fileName: file.name,
          width: imported.width,
          height: imported.height,
          mode: restoring && (prev!.mode === "background" || imported.transparent) ? prev!.mode : mode,
          transparent: imported.transparent,
          tone: imported.tone,
          slots: keepSlots ? prev!.slots : fresh.slots,
          area: keepSlots ? prev!.area : DEFAULT_AREA,
          layout: keepSlots ? prev!.layout : fresh.layout,
          gap: keepSlots ? prev!.gap : DEFAULT_GAP,
        };
        setCustomDraft(next);
        const found = imported.holes.length;
        const message = keepSlots
          ? `Design loaded. Your ${plural(next.slots.length, "photo slot was", "photo slots were")} kept.`
          : found
            ? `Design uploaded. We found ${plural(found, "transparent photo area", "transparent photo areas")} and placed a slot in each.`
            : "Design uploaded. Next, place your photo slots.";
        setNotice(note ? `${message} ${note}` : message);
        announce(message);
      } catch (err) {
        if (imported) releaseDesign(imported.id);
        if (token !== importToken.current) return;
        setError(err instanceof DesignError ? err.message : "Something went wrong reading that file. Please try another one.");
      } finally {
        if (token === importToken.current) setImporting(false);
      }
    },
    [announce, setCustomDraft],
  );

  const removeDesign = () => {
    importToken.current++;
    setImporting(false);
    setNotice(null);
    setError(null);
    if (saved) removeCustomTemplate();
    else setCustomDraft(null);
    announce("Design removed");
  };

  // ------------------------------------------------------------- Editing
  const [selectedId, setSelectedId] = useState<string | null>(() => draft?.slots[0]?.id ?? null);
  const [editArea, setEditArea] = useState(false);
  // Area editing is a mode of the slots stage only.
  useEffect(() => {
    if (step !== "slots") setEditArea(false);
  }, [step]);
  const [samplesPref, setSamplesPref] = useState<boolean | null>(null);
  const [sampleOffset, setSampleOffset] = useState(0);
  // Frames look best with faces peeking through; for backgrounds, outlines keep the design visible while placing.
  const showSamples = samplesPref ?? draft?.mode === "frame";

  useEffect(() => {
    if (draft && selectedId && !draft.slots.some((s) => s.id === selectedId)) setSelectedId(draft.slots[0]?.id ?? null);
  }, [draft, selectedId]);

  const update = useCallback(
    (next: CustomTemplateConfig, message?: string) => {
      setCustomDraft(next);
      if (message) announce(message);
    },
    [announce, setCustomDraft],
  );

  const commitRect = useCallback(
    (target: RectTarget, rect: NormalizedRect) => {
      const d = draftRef.current;
      if (!d) return;
      if (target.kind === "area") {
        const next = { ...d, area: rect };
        // An untouched auto-layout follows its area.
        update(isArranged(d) ? { ...next, slots: arrangedSlots(next) } : next);
      } else {
        update({ ...d, slots: d.slots.map((s) => (s.id === target.id ? { ...s, ...rect } : s)) });
      }
    },
    [update],
  );

  const deleteSlot = useCallback(
    (id: string) => {
      const d = draftRef.current;
      if (!d || d.slots.length <= 1) {
        announce("A template needs at least one photo");
        return;
      }
      const index = d.slots.findIndex((s) => s.id === id);
      const slots = d.slots.filter((s) => s.id !== id);
      update({ ...d, slots }, `Photo slot ${index + 1} deleted`);
      setSelectedId(slots[Math.min(index, slots.length - 1)]?.id ?? null);
    },
    [announce, update],
  );

  // ------------------------------------------------------------- Previews
  const decoded = useDecodedPhotos(state.photos);
  const samples = useMemo(() => getPlaceholderPhotos([0, 1, 2, 3].map((i) => (i * 3 + sampleOffset) % PORTRAIT_COUNT)), [sampleOffset]);
  const slotCount = draft?.slots.length ?? 0;
  const realCount = decoded.sources.slice(0, slotCount).filter(Boolean).length;
  const previewPhotos = useMemo(
    () => Array.from({ length: slotCount }, (_, i) => decoded.sources[i] ?? samples[i % samples.length]),
    [slotCount, decoded.sources, samples],
  );
  const editorPhotos = useMemo(() => (showSamples ? previewPhotos : previewPhotos.map(() => null)), [showSamples, previewPhotos]);

  const template = useMemo(() => (draft && hasDesign ? buildCustomTemplate(draft) : null), [draft, hasDesign]);
  const cleanSettings = useMemo<EditorSettings>(() => defaultEditorSettings(null), []);
  // Once this template is in use, preview it with the user's filter, caption and stickers too.
  const previewSettings = state.templateId === CUSTOM_TEMPLATE_ID ? state.editor : cleanSettings;

  const issues = useMemo(
    () => (draft && hasDesign ? slotIssues(draft, (rect) => designVisibility(draft.imageId, rect)) : []),
    [draft, hasDesign],
  );

  // ------------------------------------------------------------- Use
  const dirty = !saved || JSON.stringify(saved) !== JSON.stringify(draft);
  const inUse = state.templateId === CUSTOM_TEMPLATE_ID && !dirty;
  const useTemplate = () => {
    if (!draft || !hasDesign) return;
    const unnamed = !draft.name.trim();
    if (unnamed) setCustomDraft({ ...draft, name: nameFromFile(draft.fileName) });
    if (dirty || unnamed || state.templateId !== CUSTOM_TEMPLATE_ID) saveCustomTemplate();
    showToast({
      tone: "success",
      title: saved ? "Template updated" : "Your template is ready",
      description: `Take ${plural(draft.slots.length, "photo", "photos")} in the Camera Studio.`,
    });
    navigate("/booth", { viewTransition: true });
  };

  const copy = COPY[step];
  const stepIndex = SETUP_STEPS.findIndex((s) => s.id === step);
  const prevStep = SETUP_STEPS[stepIndex - 1]?.id;
  const nextStep = SETUP_STEPS[stepIndex + 1]?.id;
  const nameId = useId();

  return (
    <div className="flex min-h-dvh flex-col">
      <FlowHeader step={0} back={{ to: "/templates", label: "Templates" }} />
      <main className="flex-1 pt-6 pb-16 sm:pt-8">
        <PageContainer>
          <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
            <div className="max-w-xl">
              <p className="font-hand text-[24px] leading-none font-semibold text-plum">your own template</p>
              <h1 ref={headingRef} tabIndex={-1} className="mt-1.5 text-[30px] leading-[1.05] font-extrabold tracking-[-0.035em] sm:text-[38px]">
                {copy.title}
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{copy.body}</p>
            </div>
            <div className="lg:w-[420px] lg:shrink-0 xl:w-[540px]">
              <SetupSteps current={step} reachable={reachable} onChange={goTo} />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
            {/* ------------------------------------------------------ Main */}
            <section aria-label={step === "upload" ? "Your design" : "Template preview"} className="min-w-0">
              {step === "upload" &&
                (hasDesign && image ? (
                  <>
                    <DesignDetails image={image} busy={importing} onReplace={onFile} onRemove={removeDesign} confirmRemove={!!saved} />
                    {error && <ErrorNote message={error} />}
                  </>
                ) : (
                  <DesignDropzone onFile={onFile} busy={importing} error={error} />
                ))}

              {step === "slots" && draft && (
                <>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={showSamples}
                        onClick={() => setSamplesPref(!showSamples)}
                        className={`inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                          showSamples ? "border-plum bg-lavender-soft/60 text-plum" : "border-line bg-surface text-ink-soft hover:text-ink"
                        }`}
                      >
                        <Images className="size-4" aria-hidden />
                        Sample photos
                      </button>
                      {showSamples && (
                        <ShuffleButton onClick={() => setSampleOffset((o) => o + 1)} />
                      )}
                    </div>
                    <p className="hidden text-[12px] text-ink-soft sm:block">
                      <kbd className="rounded border border-line px-1 font-sans">Shift</kbd> keeps the shape ·{" "}
                      <kbd className="rounded border border-line px-1 font-sans">Alt</kbd> turns off snapping
                    </p>
                  </div>
                  <SlotCanvas
                    config={draft}
                    photos={editorPhotos}
                    settings={cleanSettings}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    onCommit={commitRect}
                    onDelete={deleteSlot}
                    onAnnounce={announce}
                    editArea={editArea}
                    className="h-[min(62dvh,560px)] sm:h-[min(70dvh,640px)] lg:sticky lg:top-24 lg:h-[calc(100dvh-19rem)] lg:min-h-[480px]"
                  />
                </>
              )}

              {(step === "preview" || step === "use") && template && (
                <>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-[12.5px] font-semibold text-success">
                      <CircleCheck className="size-4" aria-hidden />
                      Exact export layout
                    </p>
                    <div className="flex items-center gap-2 text-[12.5px] text-ink-soft">
                      {realCount > 0 ? (
                        <span>
                          Showing your {plural(realCount, "photo", "photos")}
                          {realCount < slotCount && " and samples"}
                        </span>
                      ) : (
                        <>
                          <span>Sample photos</span>
                          <ShuffleButton onClick={() => setSampleOffset((o) => o + 1)} />
                        </>
                      )}
                    </div>
                  </div>
                  <PhotoCanvasPreview
                    template={template}
                    photos={previewPhotos}
                    settings={previewSettings}
                    transparent={hasTransparentOutput(template, previewSettings.background)}
                    className="h-[min(62dvh,560px)] sm:h-[min(70dvh,640px)] lg:sticky lg:top-24 lg:h-[calc(100dvh-19rem)] lg:min-h-[480px]"
                  />
                </>
              )}
            </section>

            {/* ----------------------------------------------------- Panel */}
            <aside className="flex min-w-0 flex-col rounded-[20px] border border-line bg-surface shadow-soft lg:self-start">
              <div className="flex flex-col gap-5 p-5 sm:p-6">
                {step === "upload" && (
                  <>
                    {state.custom.lostOnReload && draft && !draft.imageId && (
                      <p className="flex gap-2 rounded-xl bg-blush-soft px-3.5 py-3 text-[13px] leading-snug text-ink">
                        <RefreshCcw className="mt-0.5 size-4 shrink-0 text-plum" aria-hidden />
                        <span>
                          The page was refreshed, so your design was cleared (it's never stored). Upload the same file to get back your{" "}
                          {plural(draft.slots.length, "photo slot", "photo slots")}.
                        </span>
                      </p>
                    )}
                    {notice && hasDesign && (
                      <p role="status" className="flex gap-2 rounded-xl bg-success/10 px-3.5 py-3 text-[13px] leading-snug text-ink">
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                        {notice}
                      </p>
                    )}
                    <div>
                      <h2 className="text-[15px] font-bold">What works best</h2>
                      <ul className="mt-3 flex flex-col gap-3 text-[13px] leading-snug text-ink-soft">
                        <Tip icon={<Layers className="size-4" />} title="Transparent PNG frame">
                          Leave see-through holes where the photos go. We find them and drop a photo slot into each.
                        </Tip>
                        <Tip icon={<Images className="size-4" />} title="Solid background (JPG, PNG, WebP)">
                          Photos are placed on top of your design. You draw where each one goes.
                        </Tip>
                        <Tip icon={<Ruler className="size-4" />} title="Size">
                          Your download is exactly your design's size. 1080 × 1920 px or larger prints crisply.
                        </Tip>
                        <Tip icon={<Sparkles className="size-4" />} title="1 to 4 photos">
                          Use as many photo areas as your design needs, up to four.
                        </Tip>
                      </ul>
                    </div>
                    <p className="inline-flex items-start gap-1.5 text-[12px] leading-snug text-ink-soft">
                      <ShieldCheck className="mt-px size-3.5 shrink-0 text-success" aria-hidden />
                      Your design is processed in this browser tab. It's never uploaded or stored.
                    </p>
                  </>
                )}

                {step === "slots" && draft && (
                  <SlotPanel
                    config={draft}
                    image={image}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    onChange={update}
                    editArea={editArea}
                    onEditArea={setEditArea}
                  />
                )}

                {(step === "preview" || step === "use") && draft && (
                  <>
                    {step === "use" && (
                      <div>
                        <label htmlFor={nameId} className="text-[13px] font-semibold text-ink">
                          Template name
                        </label>
                        <input
                          id={nameId}
                          type="text"
                          value={draft.name}
                          maxLength={NAME_MAX_LENGTH}
                          placeholder="My template"
                          onChange={(e) => setCustomDraft({ ...draft, name: e.currentTarget.value.slice(0, NAME_MAX_LENGTH) })}
                          className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink focus:border-lavender focus:outline-none"
                        />
                      </div>
                    )}
                    <dl className="grid grid-cols-2 gap-2 text-[13px]">
                      <Summary label="Mode" value={MODE_LABEL[draft.mode]} />
                      <Summary label="Photos" value={plural(draft.slots.length, "photo", "photos")} />
                      <Summary label="Export size" value={`${draft.width} × ${draft.height} px`} />
                      <Summary label="Formats" value={template && hasTransparentOutput(template, previewSettings.background) ? "PNG (transparent), JPG" : "PNG, JPG"} />
                    </dl>
                    {step === "preview" && (
                      <div>
                        <h2 className="text-[13px] font-semibold text-ink">Checks</h2>
                        {issues.length === 0 ? (
                          <p className="mt-2 flex gap-2 rounded-xl bg-success/10 px-3.5 py-3 text-[13px] leading-snug text-ink" data-checks="ok">
                            <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                            Every photo slot is inside your design and visible.
                          </p>
                        ) : (
                          <ul className="mt-2 flex flex-col gap-2" data-checks="issues">
                            {issues.map((issue) => (
                              <li
                                key={issue.message}
                                className={`flex gap-2 rounded-xl px-3.5 py-3 text-[13px] leading-snug text-ink ${issue.tone === "warning" ? "bg-warning/12" : "bg-mist"}`}
                              >
                                {issue.tone === "warning" ? (
                                  <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                                ) : (
                                  <Info className="mt-0.5 size-4 shrink-0 text-plum" aria-hidden />
                                )}
                                {issue.message}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                    {step === "use" && (
                      <p className="inline-flex items-start gap-1.5 text-[12px] leading-snug text-ink-soft">
                        <ShieldCheck className="mt-px size-3.5 shrink-0 text-success" aria-hidden />
                        Kept in this tab only. Photos and your design never leave your device.
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Step navigation */}
              <div className="sticky bottom-0 flex items-center gap-2 rounded-b-[20px] border-t border-line bg-surface/95 p-4 backdrop-blur-sm sm:px-6">
                {prevStep && (
                  <Button variant="ghost" onClick={() => goTo(prevStep)} icon={<ArrowLeft className="size-4" aria-hidden />} className="-ml-2 px-3">
                    Back
                  </Button>
                )}
                <div className="ml-auto">
                  {step === "use" ? (
                    <Button size="lg" onClick={useTemplate} disabled={!hasDesign} icon={<Camera className="size-[18px]" aria-hidden />} data-use-template>
                      {inUse ? "Back to camera" : saved && dirty ? "Save and use" : "Use this template"}
                    </Button>
                  ) : (
                    nextStep && (
                      <Button size="lg" onClick={() => goTo(nextStep)} disabled={!reachable(nextStep) || importing} iconRight={<ArrowRight className="size-4" aria-hidden />}>
                        {step === "upload" ? "Place photos" : step === "slots" ? "Preview" : "Continue"}
                      </Button>
                    )
                  )}
                </div>
              </div>
            </aside>
          </div>

          <p role="status" aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </PageContainer>
      </main>
    </div>
  );
}

function ShuffleButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Shuffle sample photos"
      title="Shuffle sample photos"
      className="inline-flex size-9 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:text-ink"
    >
      <Shuffle className="size-4" aria-hidden />
    </button>
  );
}

function Tip({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span aria-hidden className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-lavender-soft text-plum">
        {icon}
      </span>
      <span>
        <span className="block font-semibold text-ink">{title}</span>
        {children}
      </span>
    </li>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-mist px-3 py-2.5">
      <dt className="text-[11.5px] font-semibold text-ink-soft">{label}</dt>
      <dd className="mt-0.5 font-semibold text-ink tabular-nums">{value}</dd>
    </div>
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="mt-3 flex gap-2 rounded-xl bg-danger/8 px-3.5 py-3 text-[13px] leading-snug text-ink">
      <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
      {message}
    </p>
  );
}
