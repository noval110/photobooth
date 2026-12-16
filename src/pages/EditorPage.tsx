import { useCallback, useEffect, useMemo, useState } from "react";
import { Palette, RotateCcw, SlidersHorizontal, Sticker, Type } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SessionRecovery } from "../components/common/SessionRecovery";
import { ErrorState, LoadingState } from "../components/common/StatePanel";
import { BackgroundSelector } from "../components/editor/BackgroundSelector";
import { EditorTabs, type EditorTab } from "../components/editor/EditorTabs";
import { EditorToolbar } from "../components/editor/EditorToolbar";
import { FilterSelector } from "../components/editor/FilterSelector";
import { PhotoCanvasPreview } from "../components/editor/PhotoCanvasPreview";
import { TextEditor } from "../components/editor/TextEditor";
import type { StickerActions } from "../components/stickers/StickerLayer";
import { StickerStudio } from "../components/stickers/StickerStudio";
import { FlowHeader } from "../components/layout/FlowHeader";
import { PageContainer } from "../components/layout/PageContainer";
import { LinkButton } from "../components/common/Button";
import { defaultEditorSettings, useBooth, useWorkflowStep } from "../context/BoothContext";
import { useDecodedPhotos } from "../hooks/useDecodedPhotos";
import { initialPlacement, stickerLabel } from "../data/stickers";
import { autoInk, canvasFilterSupported, hasTransparentOutput } from "../services/canvasService";
import { getStickerAsset, newStickerUid, removeUpload } from "../services/stickerStore";
import type { CapturedPhoto, PhotoTemplate, PlacedSticker, StickerAsset } from "../types";

export function EditorPage() {
  useWorkflowStep("edit");
  const { template, isComplete, state } = useBooth();
  return (
    <div className="flex min-h-dvh flex-col">
      <FlowHeader step={2} back={{ to: "/booth", label: "Camera" }} />
      <main className="flex-1 pt-6 pb-16 sm:pt-8">
        <PageContainer>
          {!template ? (
            <SessionRecovery reason="no-template" />
          ) : !isComplete ? (
            <SessionRecovery reason="no-photos" afterReload={state.photosLostOnReload} />
          ) : (
            <Editor template={template} photos={state.photos as CapturedPhoto[]} />
          )}
        </PageContainer>
      </main>
    </div>
  );
}

type TabId = "filter" | "background" | "text" | "stickers";

function Editor({ template, photos }: { template: PhotoTemplate; photos: CapturedPhoto[] }) {
  const navigate = useNavigate();
  const { state, setFilter, setBackground, setText, resetEditor, addSticker, updateSticker, removeSticker, removeStickersByAsset, duplicateSticker, moveStickerLayer, clearStickers } =
    useBooth();
  const [tab, setTab] = useState<TabId>("filter");
  const decoded = useDecodedPhotos(photos);
  const settings = state.editor;

  // ----------------------------------------------------------- Stickers
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const selected = settings.stickers.find((s) => s.uid === selectedUid) ?? null;
  useEffect(() => {
    if (selectedUid && !selected) setSelectedUid(null);
  }, [selectedUid, selected]);

  const announce = useCallback((message: string) => {
    // Clear first so repeating the same message is announced again.
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(message));
  }, []);

  const stickerActions = useMemo<StickerActions & { clear: () => void; removeUpload: (assetId: string) => void }>(
    () => ({
      select: (uid) => {
        setSelectedUid(uid);
        if (uid) setTab("stickers");
      },
      commit: (uid, patch) => updateSticker(uid, patch),
      remove: (uid) => {
        removeSticker(uid);
        setSelectedUid(null);
        announce("Sticker deleted");
      },
      duplicate: (uid) => {
        const copy = newStickerUid();
        duplicateSticker(uid, copy);
        setSelectedUid(copy);
        announce("Sticker duplicated");
      },
      layer: (uid, direction) => {
        moveStickerLayer(uid, direction);
        announce(direction > 0 ? "Brought forward" : "Sent backward");
      },
      flip: (uid) => {
        const s = state.editor.stickers.find((x) => x.uid === uid);
        if (s) updateSticker(uid, { flip: !s.flip });
        announce("Flipped");
      },
      announce,
      clear: () => {
        clearStickers();
        setSelectedUid(null);
        announce("All stickers removed");
      },
      removeUpload: (assetId) => {
        removeStickersByAsset(assetId);
        removeUpload(assetId);
        announce("Upload removed");
      },
    }),
    [announce, updateSticker, removeSticker, duplicateSticker, moveStickerLayer, clearStickers, removeStickersByAsset, state.editor.stickers],
  );

  const addStickerAsset = useCallback(
    (asset: StickerAsset) => {
      const sticker: PlacedSticker = { uid: newStickerUid(), ...initialPlacement(asset, settings.stickers.length) };
      addSticker(sticker);
      setSelectedUid(sticker.uid);
      announce(`${stickerLabel(getStickerAsset(asset.id) ?? asset)} added to your photo`);
    },
    [addSticker, announce, settings.stickers.length],
  );

  const isDefault = useMemo(
    () => JSON.stringify(settings) === JSON.stringify(defaultEditorSettings(template)),
    [settings, template],
  );

  const tabs: EditorTab<TabId>[] = [
    {
      id: "filter",
      label: "Filter",
      icon: <SlidersHorizontal className="size-3.5" aria-hidden />,
      content: (
        <>
          <FilterSelector value={settings.filter} sampleUrl={photos[0]?.url ?? null} onChange={setFilter} />
          {!canvasFilterSupported && (
            <p className="mt-3 text-[12px] text-warning">
              This browser can't apply filters to the final image. Use Chrome or Edge for filters.
            </p>
          )}
        </>
      ),
    },
    {
      id: "background",
      label: "Background",
      icon: <Palette className="size-3.5" aria-hidden />,
      content: <BackgroundSelector template={template} value={settings.background} onChange={setBackground} />,
    },
    {
      id: "text",
      label: "Text",
      icon: <Type className="size-3.5" aria-hidden />,
      content: <TextEditor value={settings.text} autoInk={autoInk(template, settings.background)} onChange={setText} />,
    },
    {
      id: "stickers",
      label: "Stickers",
      icon: <Sticker className="size-3.5" aria-hidden />,
      content: <StickerStudio stickers={settings.stickers} selected={selected} onAdd={addStickerAsset} actions={stickerActions} />,
    },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-8">
      <section aria-label="Preview" className="min-w-0">
        {decoded.error ? (
          <div className="rounded-[20px] border border-line bg-surface">
            <ErrorState
              title="Couldn't load your photos"
              description={decoded.error}
              actions={<LinkButton to="/booth">Back to camera</LinkButton>}
            />
          </div>
        ) : decoded.ready ? (
          <PhotoCanvasPreview
            template={template}
            photos={decoded.sources}
            settings={settings}
            transparent={hasTransparentOutput(template, settings.background)}
            stickers={{ selectedUid, actions: stickerActions, announcement }}
            className="h-[min(58dvh,560px)] sm:h-[min(70dvh,640px)] lg:sticky lg:top-24 lg:h-[calc(100dvh-8.5rem)] lg:min-h-[560px]"
          />
        ) : (
          <div className="bg-stage flex h-[min(58dvh,560px)] sm:h-[min(70dvh,640px)] items-center justify-center rounded-[20px] lg:h-[calc(100dvh-8.5rem)]">
            <LoadingState title="Preparing your photos…" />
          </div>
        )}
      </section>

      <aside className="flex min-w-0 flex-col rounded-[20px] border border-line bg-surface shadow-soft lg:self-start">
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12px] font-semibold text-lavender">{template.name}</p>
            <button
              type="button"
              onClick={resetEditor}
              disabled={isDefault}
              className="-mt-1 -mr-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold text-ink-soft transition-colors hover:bg-mist hover:text-ink disabled:pointer-events-none disabled:opacity-40"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              Reset
            </button>
          </div>
          <h1 className="mt-1 text-[26px] leading-tight font-extrabold">Make it yours.</h1>
          <p className="mt-1.5 text-[14px] text-ink-soft">Every change shows up in the preview instantly.</p>
          <div className="mt-6">
            <EditorTabs tabs={tabs} active={tab} onChange={setTab} />
          </div>
        </div>
        <div className="sticky bottom-0 rounded-b-[20px] border-t border-line bg-surface/95 p-4 backdrop-blur-sm sm:px-6">
          <EditorToolbar
            onBack={() => navigate("/booth", { viewTransition: true })}
            onFinish={() => navigate("/result", { viewTransition: true })}
          />
        </div>
      </aside>
    </div>
  );
}
