import { useId, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Columns3, Grid2x2, LayoutDashboard, Plus, Rows3, ScanSearch, Trash2 } from "lucide-react";
import {
  arrangedSlots,
  clampRect,
  CUSTOM_PHOTO_COUNTS,
  DEFAULT_AREA,
  isArranged,
  makeSlot,
  MAX_CUSTOM_PHOTOS,
  MAX_GAP,
  MIN_SLOT,
  moveSlot,
  resizeSlotList,
} from "../../data/customTemplate";
import type { DesignImage } from "../../services/customTemplateStore";
import type { CustomSlot, CustomSlotLayout, CustomTemplateConfig } from "../../types";
import { Button } from "../common/Button";
import { SegmentedControl } from "../common/SegmentedControl";
import { ModePicker } from "./ModePicker";

type Props = {
  config: CustomTemplateConfig;
  image: DesignImage | undefined;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onChange: (next: CustomTemplateConfig, message?: string) => void;
  editArea: boolean;
  onEditArea: (on: boolean) => void;
};

const LAYOUTS: { value: CustomSlotLayout; label: string; icon: ReactNode }[] = [
  { value: "column", label: "Column", icon: <Rows3 className="size-3.5" aria-hidden /> },
  { value: "row", label: "Row", icon: <Columns3 className="size-3.5" aria-hidden /> },
  { value: "grid", label: "Grid", icon: <Grid2x2 className="size-3.5" aria-hidden /> },
];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Side panel of the slot editor: mode, photo count, slot order and exact geometry, auto-arrange. */
export function SlotPanel({ config, image, selectedId, onSelect, onChange, editArea, onEditArea }: Props) {
  const { slots, width: W, height: H } = config;
  const selectedIndex = slots.findIndex((s) => s.id === selectedId);
  const selected = selectedIndex >= 0 ? slots[selectedIndex] : null;
  const recommended = image?.transparent ? "frame" : "background";
  const arranged = isArranged(config);
  const holes = image?.holes ?? [];

  const setCount = (n: number) => {
    if (n === slots.length) return;
    // Untouched auto-layouts re-flow; hand-placed slots are kept and new ones added beside them.
    const next = arranged ? arrangedSlots(config, n) : resizeSlotList(config, n);
    onChange({ ...config, slots: next }, plural(n, "photo slot", "photo slots"));
    if (!next.some((s) => s.id === selectedId)) onSelect(next[next.length - 1]?.id ?? null);
  };

  const addSlot = () => {
    if (slots.length >= MAX_CUSTOM_PHOTOS) return;
    const slot = makeSlot(config);
    onChange({ ...config, slots: [...slots, slot] }, `Photo slot ${slots.length + 1} added`);
    onSelect(slot.id);
  };

  const removeSlot = (id: string) => {
    if (slots.length <= 1) return;
    const index = slots.findIndex((s) => s.id === id);
    const next = slots.filter((s) => s.id !== id);
    onChange({ ...config, slots: next }, `Photo slot ${index + 1} deleted`);
    onSelect(next[Math.min(index, next.length - 1)]?.id ?? null);
  };

  const reorder = (index: number, direction: -1 | 1) => {
    const next = moveSlot(slots, index, direction);
    if (next === slots) return;
    onChange({ ...config, slots: next }, `Now photo ${index + direction + 1}`);
  };

  const updateSelected = (patch: Partial<CustomSlot>) => {
    if (!selected) return;
    const rect = clampRect({ ...selected, ...patch });
    onChange({ ...config, slots: slots.map((s) => (s.id === selected.id ? { ...s, ...rect } : s)) });
  };

  const setLayout = (layout: CustomSlotLayout) => {
    const next = { ...config, layout };
    onChange(arranged ? { ...next, slots: arrangedSlots(next) } : next);
  };

  const setGap = (gap: number) => {
    const next = { ...config, gap };
    onChange(arranged ? { ...next, slots: arrangedSlots(next) } : next);
  };

  const arrange = () => {
    onChange({ ...config, slots: arrangedSlots(config) }, `Arranged ${plural(slots.length, "photo", "photos")} in a ${config.layout}`);
  };

  const useHoles = () => {
    const next: CustomSlot[] = holes.map((h, i) => ({ id: slots[i]?.id ?? `slot-${i + 1}`, ...clampRect(h) }));
    onChange({ ...config, slots: next }, `${plural(next.length, "slot", "slots")} placed over the transparent areas`);
    onSelect(next[0]?.id ?? null);
  };

  return (
    <div className="flex flex-col gap-6">
      <ModePicker
        value={config.mode}
        recommended={recommended}
        transparent={config.transparent}
        onChange={(mode) => onChange({ ...config, mode }, mode === "frame" ? "Transparent frame mode" : "Background mode")}
      />

      <section aria-labelledby="slots-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="slots-heading" className="text-[13px] font-semibold text-ink">
            Photos
          </h2>
          <SegmentedControl
            label="Number of photos"
            value={slots.length}
            options={CUSTOM_PHOTO_COUNTS.map((n) => ({ value: n, label: n, ariaLabel: plural(n, "photo", "photos") }))}
            onChange={setCount}
          />
        </div>
        <p className="mt-1.5 text-[12px] leading-snug text-ink-soft">Photos are taken in this order. Photo 1 fills slot 1.</p>

        <ol aria-label="Photo slots, in capture order" className="mt-3 flex flex-col gap-1.5">
          {slots.map((slot, i) => {
            const active = slot.id === selectedId;
            return (
              <li
                key={slot.id}
                className={`rounded-2xl border transition-colors ${active ? "border-plum/60 bg-lavender-soft/35" : "border-line bg-surface"}`}
              >
                <div className="flex items-center gap-1 p-1.5">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelect(active ? null : slot.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 py-1 text-left"
                  >
                    <span
                      aria-hidden
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${active ? "bg-plum text-white" : "bg-mist text-ink"}`}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13.5px] font-semibold text-ink">Photo {i + 1}</span>
                      <span className="block text-[12px] text-ink-soft tabular-nums">
                        {Math.round(slot.width * W)} × {Math.round(slot.height * H)} px
                      </span>
                    </span>
                  </button>
                  <IconAction label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => reorder(i, -1)}>
                    <ArrowUp className="size-4" />
                  </IconAction>
                  <IconAction label={`Move photo ${i + 1} later`} disabled={i === slots.length - 1} onClick={() => reorder(i, 1)}>
                    <ArrowDown className="size-4" />
                  </IconAction>
                  <IconAction label={`Delete photo slot ${i + 1}`} danger disabled={slots.length <= 1} onClick={() => removeSlot(slot.id)}>
                    <Trash2 className="size-4" />
                  </IconAction>
                </div>
                {active && (
                  <fieldset className="grid grid-cols-4 gap-2 border-t border-line/80 px-3 pt-2.5 pb-3">
                    <legend className="sr-only">Position and size of photo {i + 1}, in pixels</legend>
                    <NumberField label="X" value={Math.round(slot.x * W)} min={0} max={Math.round((1 - slot.width) * W)} onChange={(v) => updateSelected({ x: v / W })} />
                    <NumberField label="Y" value={Math.round(slot.y * H)} min={0} max={Math.round((1 - slot.height) * H)} onChange={(v) => updateSelected({ y: v / H })} />
                    <NumberField label="W" value={Math.round(slot.width * W)} min={Math.ceil(MIN_SLOT * W)} max={W} onChange={(v) => updateSelected({ width: v / W })} />
                    <NumberField label="H" value={Math.round(slot.height * H)} min={Math.ceil(MIN_SLOT * H)} max={H} onChange={(v) => updateSelected({ height: v / H })} />
                  </fieldset>
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-2.5 flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={addSlot} disabled={slots.length >= MAX_CUSTOM_PHOTOS} icon={<Plus className="size-3.5" aria-hidden />}>
            Add photo slot
          </Button>
          {holes.length > 0 && (
            <Button variant="ghost" size="sm" onClick={useHoles} icon={<ScanSearch className="size-3.5" aria-hidden />}>
              Fit to transparent areas
            </Button>
          )}
        </div>
        {slots.length >= MAX_CUSTOM_PHOTOS && <p className="mt-1.5 text-[12px] text-ink-soft">Templates take up to 4 photos.</p>}
      </section>

      <section aria-labelledby="arrange-heading" className="rounded-2xl bg-mist/70 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="arrange-heading" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
            <LayoutDashboard className="size-4 text-plum" aria-hidden />
            Auto-arrange
          </h2>
          <button
            type="button"
            aria-pressed={editArea}
            onClick={() => onEditArea(!editArea)}
            className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
              editArea ? "bg-[#FF4FA3] text-white" : "bg-surface text-ink-soft hover:text-ink"
            }`}
          >
            {editArea ? "Done with area" : "Set photo area"}
          </button>
        </div>
        <p className="mt-1 text-[12px] leading-snug text-ink-soft">
          {editArea
            ? "Drag the pink box (or use its handles) to mark the part of your design the photos should fill."
            : "Lay the photos out evenly inside the photo area of your design."}
        </p>
        <div className="mt-3 flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-ink">Layout</span>
            <SegmentedControl
              label="Arrangement"
              value={config.layout}
              options={LAYOUTS.map((l) => ({ value: l.value, label: <>{l.icon}{l.label}</>, ariaLabel: l.label }))}
              onChange={setLayout}
              className="w-full bg-surface"
            />
          </div>
          <label className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] font-medium text-ink">Spacing</span>
            <input
              type="range"
              min={0}
              max={MAX_GAP}
              step={0.005}
              value={config.gap}
              onChange={(e) => setGap(Number(e.currentTarget.value))}
              className="w-full max-w-48 min-w-0 accent-plum"
              aria-valuetext={`${Math.round(config.gap * Math.min(W, H))} pixels`}
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={arrange} disabled={arranged}>
              {arranged ? "Arranged" : `Arrange ${plural(slots.length, "photo", "photos")}`}
            </Button>
            {(config.area.x !== DEFAULT_AREA.x || config.area.width !== DEFAULT_AREA.width || config.area.y !== DEFAULT_AREA.y || config.area.height !== DEFAULT_AREA.height) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  const next = { ...config, area: DEFAULT_AREA };
                  onChange(arranged ? { ...next, slots: arrangedSlots(next) } : next, "Photo area reset");
                }}
              >
                Reset area
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function IconAction({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-30 ${
        danger ? "text-danger hover:bg-danger/10" : "text-ink-soft hover:bg-mist hover:text-ink"
      }`}
    >
      <span aria-hidden>{children}</span>
    </button>
  );
}

/** Pixel input. Keeps what you type while editing; commits valid values live and clamps on blur. */
function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const commit = (raw: string, clampValue: boolean) => {
    const v = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(v)) return;
    if (clampValue) onChange(Math.min(max, Math.max(min, Math.round(v))));
    else if (v >= min && v <= max) onChange(Math.round(v));
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[11px] font-semibold text-ink-soft">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        value={text ?? String(value)}
        min={min}
        max={max}
        step={1}
        onFocus={() => setText(String(value))}
        onChange={(e) => {
          setText(e.currentTarget.value);
          commit(e.currentTarget.value, false);
        }}
        onBlur={(e) => {
          commit(e.currentTarget.value, true);
          setText(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className="mt-0.5 h-9 w-full min-w-0 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink tabular-nums focus:border-lavender focus:outline-none"
      />
    </div>
  );
}
