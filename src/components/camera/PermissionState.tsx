import { CameraOff, LoaderCircle, RotateCcw, ShieldCheck } from "lucide-react";
import type { CameraError } from "../../types";
import { Button } from "../common/Button";

type Props =
  | { variant: "pending" }
  | { variant: "error"; error: CameraError; onRetry: () => void };

/** Overlay shown on the camera preview while waiting for permission or after a failure. */
export function PermissionState(props: Props) {
  if (props.variant === "pending") {
    return (
      <div role="status" aria-live="polite" className="flex max-w-xs flex-col items-center gap-3 text-center text-white">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10">
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
        </span>
        <div>
          <p className="font-display text-base font-bold">Waiting for your camera</p>
          <p className="mt-1 text-[13px] leading-relaxed text-white/70">
            If your browser asks, choose <strong className="font-semibold text-white">Allow</strong> so AngelicaStudio can
            see you.
          </p>
        </div>
        <p className="mt-1 inline-flex items-center gap-1.5 text-[12px] text-white/55">
          <ShieldCheck className="size-3.5" aria-hidden /> Video never leaves this device
        </p>
      </div>
    );
  }

  const { error, onRetry } = props;
  const canRetry = error.kind !== "unsupported" && error.kind !== "insecure-context";
  return (
    <div role="alert" className="flex max-w-sm flex-col items-center gap-3 px-6 text-center text-white">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-[#D9534F]/20 text-[#F5A3A0]">
        <CameraOff className="size-5" aria-hidden />
      </span>
      <div>
        <p className="font-display text-base font-bold">{error.title}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-white/70">{error.message}</p>
      </div>
      {canRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} icon={<RotateCcw className="size-4" aria-hidden />}>
          Try again
        </Button>
      )}
    </div>
  );
}
