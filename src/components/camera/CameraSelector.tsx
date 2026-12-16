import { ChevronDown, Video } from "lucide-react";
import { cameraLabel } from "../../services/cameraService";

type Props = {
  devices: MediaDeviceInfo[];
  activeDeviceId: string | null;
  onSelect: (deviceId: string) => void;
  disabled?: boolean;
};

/** Only rendered when more than one camera is available. */
export function CameraSelector({ devices, activeDeviceId, onSelect, disabled }: Props) {
  if (devices.length < 2) return null;
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Camera</span>
      <Video className="pointer-events-none absolute left-3 size-3.5 text-white/80" aria-hidden />
      <select
        value={activeDeviceId ?? ""}
        onChange={(e) => onSelect(e.target.value)}
        disabled={disabled}
        className="h-8 max-w-[11rem] appearance-none truncate rounded-full bg-black/45 pr-8 pl-8 text-[12px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/60 disabled:opacity-50 sm:max-w-[14rem]"
      >
        {devices.map((device, i) => (
          <option key={device.deviceId || i} value={device.deviceId} className="text-ink">
            {cameraLabel(device, i)}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 size-3.5 text-white/80" aria-hidden />
    </label>
  );
}
