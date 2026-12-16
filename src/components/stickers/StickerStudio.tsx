import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { BringToFront, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Copy, FlipHorizontal2, ImagePlus, Keyboard, Layers, SendToBack, Trash2, X } from "lucide-react";
import {
  charactersIn,
  FEATURED_STICKERS,
  getStickerCharacter,
  posesOf,
  STICKER_COLLECTION_META,
  STICKER_COLLECTIONS,
  STICKER_SIZE,
  stickerCount,
  stickerLabel,
} from "../../data/stickers";
import { addUpload, getStickerAsset, UPLOAD_TYPES, UploadError, useUploads } from "../../services/stickerStore";
import type { PlacedSticker, StickerAsset, StickerCollection } from "../../types";
import type { StickerActions } from "./StickerLayer";

type Props = {
  stickers: PlacedSticker[];
  selected: PlacedSticker | null;
  onAdd: (asset: StickerAsset) => void;
  actions: StickerActions & { clear: () => void; removeUpload: (assetId: string) => void };
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Character-first sticker browser plus controls for the selected sticker. */
export function StickerStudio({ stickers, selected, onAdd, actions }: Props) {
  const [collection, setCollection] = useState<StickerCollection>("superhero");
  const uploads = useUploads();

  return (
    <div className="flex flex-col gap-7">
      {selected && <SelectedCard sticker={selected} stickers={stickers} actions={actions} />}

      <section aria-labelledby="featured-characters">
        <h2 id="featured-characters" className="text-[15px] font-bold">
          Featured characters
        </h2>
        <ul className="-mx-5 mt-3 flex snap-x scroll-px-5 gap-3 overflow-x-auto overscroll-x-contain px-5 pb-2 [scrollbar-width:thin] sm:-mx-6 sm:scroll-px-6 sm:px-6">
          {FEATURED_STICKERS.map((asset) => {
            const character = getStickerCharacter(asset.character);
            const meta = STICKER_COLLECTION_META[asset.collection];
            return (
              <li key={asset.id} className="shrink-0 snap-start">
                <button
                  type="button"
                  onClick={() => onAdd(asset)}
                  aria-label={`Add ${stickerLabel(asset)}`}
                  className="group flex w-[132px] flex-col overflow-hidden rounded-[22px] border border-line bg-surface text-left transition-[translate,box-shadow] duration-200 hover:shadow-soft motion-safe:hover:-translate-y-0.5"
                >
                  <span className="flex h-[150px] items-center justify-center p-2.5" style={{ background: meta.stage }}>
                    <img src={asset.src} alt="" width={asset.width} height={asset.height} decoding="async" className="h-full w-full object-contain transition-transform duration-300 motion-safe:group-hover:scale-105" />
                  </span>
                  <span className="px-3 pt-2 pb-2.5">
                    <span className="block truncate text-[13.5px] font-bold text-ink">{character?.name ?? asset.pose}</span>
                    <span className="block truncate text-[11.5px] text-ink-soft">{meta.label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="sticker-library">
        <h2 id="sticker-library" className="text-[15px] font-bold">
          Character library
        </h2>
        <div role="group" aria-label="Sticker collections" className="-mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6">
          {STICKER_COLLECTIONS.map((c) => {
            const active = c.id === collection;
            const count = c.id === "uploads" ? uploads.length : stickerCount(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCollection(c.id)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                  active ? "border-transparent text-white" : "border-line bg-surface text-ink-soft hover:text-ink"
                }`}
                style={active ? { backgroundColor: c.accent } : undefined}
              >
                {c.label}
                <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${active ? "bg-white/20" : "bg-mist"}`}>{count}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          {collection === "uploads" ? (
            <Uploads uploads={uploads} onAdd={onAdd} onRemove={actions.removeUpload} />
          ) : (
            <div className="flex flex-col gap-6">
              {charactersIn(collection).map((character) => {
                const poses = posesOf(character.id);
                return (
                  <section key={character.id} aria-label={character.name}>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-[14px] font-bold">{character.name}</h3>
                      <span className="text-[11.5px] text-ink-muted">
                        {poses.length} {collection === "effects" ? "styles" : "poses"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-ink-soft">{character.blurb}</p>
                    <ul className="mt-2.5 grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2">
                      {poses.map((asset) => (
                        <li key={asset.id}>
                          <StickerTile asset={asset} onAdd={onAdd} />
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {stickers.length > 0 && <LayerList stickers={stickers} selected={selected} actions={actions} />}
    </div>
  );
}

function StickerTile({ asset, onAdd }: { asset: StickerAsset; onAdd: (a: StickerAsset) => void }) {
  const meta = STICKER_COLLECTION_META[asset.collection];
  return (
    <button type="button" onClick={() => onAdd(asset)} aria-label={`Add ${stickerLabel(asset)}`} className="group flex w-full flex-col items-center gap-1.5 text-center">
      <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-[18px] p-2 ring-1 ring-black/5 transition-[box-shadow] duration-200 group-hover:ring-2 group-hover:ring-plum/40" style={{ background: meta.stage }}>
        <img
          src={asset.src}
          alt=""
          width={asset.width}
          height={asset.height}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain transition-transform duration-300 motion-safe:group-hover:scale-[1.07] motion-safe:group-hover:-rotate-2"
        />
      </span>
      <span className="w-full truncate text-[11.5px] font-semibold text-ink-soft group-hover:text-ink">{asset.pose}</span>
    </button>
  );
}

function Uploads({ uploads, onAdd, onRemove }: { uploads: StickerAsset[]; onAdd: (a: StickerAsset) => void; onRemove: (id: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);

  const handleFiles = async (files: FileList | File[]) => {
    setError(null);
    setBusy(true);
    const problems: string[] = [];
    let last: StickerAsset | null = null;
    for (const file of Array.from(files)) {
      try {
        last = await addUpload(file);
      } catch (e) {
        problems.push(e instanceof UploadError ? e.message : `${file.name} couldn't be added.`);
      }
    }
    setBusy(false);
    if (problems.length) setError(problems.join(" "));
    if (last) onAdd(last);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center rounded-[22px] border-2 border-dashed px-5 py-6 text-center transition-colors ${over ? "border-plum bg-lavender-soft" : "border-line bg-mist/50"}`}
      >
        <span className="flex size-11 items-center justify-center rounded-2xl bg-surface text-plum shadow-soft">
          <ImagePlus className="size-5" aria-hidden />
        </span>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          aria-describedby={hintId}
          className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[13.5px] font-semibold text-canvas transition-colors hover:bg-ink/85 disabled:opacity-60"
        >
          {busy ? "Adding…" : "Upload character"}
        </button>
        <p id={hintId} className="mt-2.5 max-w-[17rem] text-[12px] leading-relaxed text-ink-soft">
          Or drop images here. Transparent PNG or WebP works best. Your images stay on this device and disappear when you close the tab.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={UPLOAD_TYPES.join(",")}
          multiple
          hidden
          aria-label="Upload character images"
          onChange={(e) => {
            if (e.target.files?.length) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-[12.5px] text-danger">
          {error}
        </p>
      )}
      {uploads.length > 0 && (
        <ul className="mt-4 grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2">
          {uploads.map((asset) => (
            <li key={asset.id} className="relative">
              <StickerTile asset={asset} onAdd={onAdd} />
              <button
                type="button"
                onClick={() => onRemove(asset.id)}
                aria-label={`Remove upload ${asset.pose}`}
                className="absolute -top-1.5 -right-1.5 inline-flex size-7 items-center justify-center rounded-full border border-line bg-surface text-ink-soft shadow-soft hover:text-danger"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SelectedCard({ sticker, stickers, actions }: { sticker: PlacedSticker; stickers: PlacedSticker[]; actions: Props["actions"] }) {
  const asset = getStickerAsset(sticker.assetId);
  const sizeId = useId();
  const rotId = useId();
  if (!asset) return null;
  const index = stickers.findIndex((s) => s.uid === sticker.uid);
  const size = Math.round(sticker.size * 100);
  const rotation = Math.round(sticker.rotation);
  const nudge = (dx: number, dy: number, label: string) => {
    actions.commit(sticker.uid, { x: clamp(sticker.x + dx, 0, 1), y: clamp(sticker.y + dy, 0, 1) });
    actions.announce(label);
  };
  const meta = STICKER_COLLECTION_META[asset.collection];

  return (
    <section aria-label="Selected sticker" className="rounded-[22px] border border-line bg-mist/40 p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl p-1.5" style={{ background: meta.stage }}>
          <img src={asset.src} alt="" className="max-h-full max-w-full object-contain" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">Selected</p>
          <p className="truncate text-[14.5px] font-bold">{stickerLabel(asset)}</p>
        </div>
        <button
          type="button"
          onClick={() => actions.remove(sticker.uid)}
          aria-label="Delete sticker"
          className="inline-flex size-9 items-center justify-center rounded-full text-danger hover:bg-danger/10"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>

      <div className="mt-4 grid gap-3">
        <div className="grid grid-cols-[64px_1fr_44px] items-center gap-2">
          <label htmlFor={sizeId} className="text-[12.5px] font-semibold text-ink-soft">
            Size
          </label>
          <input
            id={sizeId}
            type="range"
            min={Math.round(STICKER_SIZE.min * 100)}
            max={Math.round(STICKER_SIZE.max * 100)}
            value={size}
            aria-valuetext={`${size} percent`}
            onChange={(e) => actions.commit(sticker.uid, { size: Number(e.target.value) / 100 })}
            className="w-full accent-plum"
          />
          <span className="text-right text-[12px] text-ink-soft tabular-nums">{size}%</span>
        </div>
        <div className="grid grid-cols-[64px_1fr_44px] items-center gap-2">
          <label htmlFor={rotId} className="text-[12.5px] font-semibold text-ink-soft">
            Rotate
          </label>
          <input
            id={rotId}
            type="range"
            min={-180}
            max={180}
            value={rotation}
            aria-valuetext={`${rotation} degrees`}
            onChange={(e) => actions.commit(sticker.uid, { rotation: Number(e.target.value) })}
            className="w-full accent-plum"
          />
          <span className="text-right text-[12px] text-ink-soft tabular-nums">{rotation}°</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Move sticker" className="grid grid-cols-3 grid-rows-2 gap-1">
          <NudgeButton label="Move up" className="col-start-2" onClick={() => nudge(0, -0.02, "Moved up")}>
            <ChevronUp className="size-4" />
          </NudgeButton>
          <NudgeButton label="Move left" className="col-start-1 row-start-2" onClick={() => nudge(-0.02, 0, "Moved left")}>
            <ChevronLeft className="size-4" />
          </NudgeButton>
          <NudgeButton label="Move down" className="col-start-2 row-start-2" onClick={() => nudge(0, 0.02, "Moved down")}>
            <ChevronDown className="size-4" />
          </NudgeButton>
          <NudgeButton label="Move right" className="col-start-3 row-start-2" onClick={() => nudge(0.02, 0, "Moved right")}>
            <ChevronRight className="size-4" />
          </NudgeButton>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <ActionChip onClick={() => actions.duplicate(sticker.uid)} icon={<Copy className="size-3.5" aria-hidden />}>
            Duplicate
          </ActionChip>
          <ActionChip onClick={() => actions.flip(sticker.uid)} icon={<FlipHorizontal2 className="size-3.5" aria-hidden />}>
            Flip
          </ActionChip>
          <ActionChip onClick={() => actions.layer(sticker.uid, 1)} disabled={index === stickers.length - 1} icon={<BringToFront className="size-3.5" aria-hidden />}>
            Forward
          </ActionChip>
          <ActionChip onClick={() => actions.layer(sticker.uid, -1)} disabled={index === 0} icon={<SendToBack className="size-3.5" aria-hidden />}>
            Backward
          </ActionChip>
        </div>
      </div>

      <details className="group mt-3 text-[12.5px] text-ink-soft">
        <summary className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-ink-soft hover:text-ink">
          <Keyboard className="size-3.5" aria-hidden />
          Keyboard shortcuts
        </summary>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="font-semibold text-ink">Arrows</dt>
          <dd>Move (Shift for bigger steps)</dd>
          <dt className="font-semibold text-ink">+ / −</dt>
          <dd>Resize</dd>
          <dt className="font-semibold text-ink">[ / ]</dt>
          <dd>Rotate (Shift for 15°)</dd>
          <dt className="font-semibold text-ink">Page Up / Down</dt>
          <dd>Layer order</dd>
          <dt className="font-semibold text-ink">Ctrl + D</dt>
          <dd>Duplicate</dd>
          <dt className="font-semibold text-ink">Delete</dt>
          <dd>Remove</dd>
        </dl>
      </details>
    </section>
  );
}

function NudgeButton({ label, onClick, className = "", children }: { label: string; onClick: () => void; className?: string; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className={`inline-flex size-8 items-center justify-center rounded-lg border border-line bg-surface text-ink hover:bg-mist ${className}`}>
      <span aria-hidden>{children}</span>
    </button>
  );
}

function ActionChip({ onClick, icon, disabled, children }: { onClick: () => void; icon: ReactNode; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12.5px] font-semibold text-ink hover:bg-mist disabled:pointer-events-none disabled:opacity-40"
    >
      {icon}
      {children}
    </button>
  );
}

function LayerList({ stickers, selected, actions }: { stickers: PlacedSticker[]; selected: PlacedSticker | null; actions: Props["actions"] }) {
  const top = [...stickers].reverse();
  return (
    <section aria-labelledby="layers-heading">
      <div className="flex items-center justify-between">
        <h2 id="layers-heading" className="inline-flex items-center gap-1.5 text-[15px] font-bold">
          <Layers className="size-4 text-ink-soft" aria-hidden />
          On your photo
          <span className="text-[12px] font-semibold text-ink-muted tabular-nums">({stickers.length})</span>
        </h2>
        <button type="button" onClick={actions.clear} className="rounded-full px-2.5 py-1 text-[12px] font-semibold text-ink-soft hover:bg-mist hover:text-danger">
          Remove all
        </button>
      </div>
      <p className="mt-0.5 text-[12px] text-ink-muted">Top of the list is in front.</p>
      <ul className="mt-2.5 flex flex-col gap-1.5">
        {top.map((s) => {
          const asset = getStickerAsset(s.assetId);
          if (!asset) return null;
          const active = s.uid === selected?.uid;
          return (
            <li key={s.uid}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => actions.select(active ? null : s.uid)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-1.5 pr-3 text-left transition-colors ${active ? "border-plum bg-lavender-soft/60" : "border-line bg-surface hover:bg-mist"}`}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl p-1" style={{ background: STICKER_COLLECTION_META[asset.collection].stage }}>
                  <img src={asset.src} alt="" className="max-h-full max-w-full object-contain" style={{ transform: s.flip ? "scaleX(-1)" : undefined }} />
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{stickerLabel(asset)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
