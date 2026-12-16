import { useEffect, useRef, useState } from "react";
import { Camera, ImageIcon, Plus, RotateCcw, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button, LinkButton } from "../components/common/Button";
import { SessionRecovery } from "../components/common/SessionRecovery";
import { ErrorState, LoadingState } from "../components/common/StatePanel";
import { useToast } from "../components/common/Toast";
import { FlowHeader } from "../components/layout/FlowHeader";
import { PageContainer } from "../components/layout/PageContainer";
import { DownloadButton } from "../components/result/DownloadButton";
import { ResultPreview } from "../components/result/ResultPreview";
import { SuccessFeedback } from "../components/result/SuccessFeedback";
import { useBooth, useWorkflowStep } from "../context/BoothContext";
import { useDecodedPhotos } from "../hooks/useDecodedPhotos";
import { exportComposition, hasTransparentOutput, type ExportResult } from "../services/canvasService";
import type { CapturedPhoto, EditorSettings, ExportFormat, PhotoTemplate } from "../types";
import { downloadBlob, formatBytes, timestampedFilename } from "../utils/imageUtils";

export function ResultPage() {
  useWorkflowStep("result");
  const { template, isComplete, state } = useBooth();
  return (
    <div className="flex min-h-dvh flex-col">
      <FlowHeader step={3} back={{ to: "/editor", label: "Editor" }} />
      <main className="flex-1 pt-6 pb-16 sm:pt-8">
        <PageContainer>
          {!template ? (
            <SessionRecovery reason="no-template" />
          ) : !isComplete ? (
            <SessionRecovery reason="no-photos" afterReload={state.photosLostOnReload} />
          ) : (
            <Result template={template} photos={state.photos as CapturedPhoto[]} settings={state.editor} />
          )}
        </PageContainer>
      </main>
    </div>
  );
}

type Exports = Partial<Record<ExportFormat, ExportResult>>;

function Result({ template, photos, settings }: { template: PhotoTemplate; photos: CapturedPhoto[]; settings: EditorSettings }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { resetSession } = useBooth();
  const decoded = useDecodedPhotos(photos);

  const [exportsDone, setExports] = useState<Exports>({});
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [downloaded, setDownloaded] = useState<Partial<Record<ExportFormat, string>>>({});
  const [lastFile, setLastFile] = useState<string | null>(null);
  // One timestamp for the whole result so PNG and JPG carry the same date stamp.
  const renderDate = useRef(new Date());

  // Render the full-resolution PNG once; the preview shows exactly this file.
  useEffect(() => {
    if (!decoded.ready) return;
    let alive = true;
    let url: string | null = null;
    exportComposition({ template, photos: decoded.sources, settings, date: renderDate.current }, "png")
      .then((result) => {
        if (!alive) return;
        url = URL.createObjectURL(result.blob);
        setPreviewUrl(url);
        setExports({ png: result });
      })
      .catch((err) => alive && setRenderError(err instanceof Error ? err.message : "Rendering failed."));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [decoded.ready, decoded.sources, template, settings]);

  const download = async (format: ExportFormat) => {
    if (busy) return;
    setBusy(format);
    try {
      let result = exportsDone[format];
      if (!result) {
        result = await exportComposition(
          { template, photos: decoded.sources, settings, date: renderDate.current },
          format,
        );
        const fresh = result;
        setExports((prev) => ({ ...prev, [format]: fresh }));
      }
      const filename = timestampedFilename(format === "png" ? "png" : "jpg");
      downloadBlob(result.blob, filename);
      setDownloaded((prev) => ({ ...prev, [format]: filename }));
      setLastFile(filename);
      showToast({ tone: "success", title: `${format === "png" ? "PNG" : "JPG"} download started`, description: filename });
    } catch (err) {
      showToast({
        tone: "error",
        title: "Download failed",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusy(null);
    }
  };

  const startNewSession = () => {
    resetSession();
    navigate("/templates", { viewTransition: true });
  };

  const png = exportsDone.png;
  const transparent = hasTransparentOutput(template, settings.background);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
      <section aria-label="Final photo" className="min-w-0">
        {renderError || decoded.error ? (
          <div className="rounded-[20px] border border-line bg-surface">
            <ErrorState
              title="We couldn't develop your photo"
              description={renderError ?? decoded.error}
              actions={<LinkButton to="/editor">Back to editor</LinkButton>}
            />
          </div>
        ) : previewUrl && png ? (
          <ResultPreview
            url={previewUrl}
            width={png.width}
            height={png.height}
            transparent={transparent}
            templateName={template.name}
          />
        ) : (
          <div className="bg-stage flex min-h-[420px] items-center justify-center rounded-[24px] lg:min-h-[640px]">
            <LoadingState title="Developing your photo…" description="Rendering at full resolution." />
          </div>
        )}
      </section>

      <aside className="flex flex-col gap-5 rounded-[20px] border border-line bg-surface p-5 shadow-soft sm:p-6 lg:sticky lg:top-24 lg:self-start">
        <div>
          <p className="text-[12px] font-semibold text-lavender">{template.name}</p>
          <h1 className="mt-1 text-[26px] leading-tight font-extrabold">Your photo is ready!</h1>
          {png ? (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] text-ink-soft tabular-nums">
              <ImageIcon className="size-3.5" aria-hidden />
              {png.width} × {png.height} px · PNG {formatBytes(png.blob.size)}
            </p>
          ) : (
            <p className="mt-1.5 text-[13px] text-ink-soft">Preparing the full-size file…</p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <DownloadButton
            format="png"
            variant="primary"
            busy={busy === "png"}
            done={!!downloaded.png}
            disabled={!png || (busy !== null && busy !== "png")}
            onDownload={download}
          />
          <DownloadButton
            format="jpeg"
            variant="secondary"
            busy={busy === "jpeg"}
            done={!!downloaded.jpeg}
            disabled={!png || (busy !== null && busy !== "jpeg")}
            onDownload={download}
          />
          {transparent && (
            <p className="text-[12px] text-ink-soft">PNG keeps the transparent background. JPG uses white.</p>
          )}
        </div>

        <SuccessFeedback filename={lastFile} />

        <div className="border-t border-line pt-4">
          <div className="flex flex-col gap-1">
            <Button
              variant="ghost"
              onClick={() => navigate("/booth", { viewTransition: true })}
              icon={<RotateCcw className="size-4" aria-hidden />}
              className="justify-start px-3"
            >
              Retake Photos
            </Button>
            <Button
              variant="ghost"
              onClick={startNewSession}
              icon={<Plus className="size-4" aria-hidden />}
              className="justify-start px-3"
            >
              Create New Session
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-mist px-3.5 py-3">
          <p className="font-hand text-[20px] leading-none font-semibold text-plum">Made with AngelicaStudio.</p>
          <Camera className="size-4 text-lavender" aria-hidden />
        </div>
        <p className="-mt-2 inline-flex items-center gap-1.5 text-[12px] text-ink-soft">
          <ShieldCheck className="size-3.5 text-success" aria-hidden />
          Created on your device. We never see your photos.
        </p>
      </aside>
    </div>
  );
}
