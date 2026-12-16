/** Normalized rectangle: every value is a fraction (0–1) of the template width/height. */
export type NormalizedRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/** A photo slot. `rotate` tilts it (degrees); `clip` is a polygon in slot-relative 0–1 coords. */
export type PhotoSlot = NormalizedRect & {
  /** Stable id (custom templates), e.g. "slot-1". Photo N always fills slot N. */
  id?: string;
  rotate?: number;
  clip?: [number, number][];
  /** Per-slot override of the template's photo border colour. */
  borderColor?: string;
};

export type TemplateCategory =
  | "superhero"
  | "kpop"
  | "anime"
  | "y2k"
  | "vintage"
  | "kawaii"
  | "cinematic"
  | "seasonal";

export type TextAlign = "left" | "center" | "right";

export type GradientStop = [offset: number, color: string];

/** Solid colour, or a gradient defined in normalized coordinates. */
export type TemplateBackground =
  | string
  | { type: "linear"; angle: number; stops: GradientStop[] }
  | { type: "radial"; x: number; y: number; radius: number; stops: GradientStop[] };

export type TextEffect = {
  /** Vertical gradient fill (e.g. chrome lettering). Overrides the flat colour. */
  gradient?: string[];
  stroke?: { color: string; width: number };
  glow?: { color: string; blur: number };
  shadow?: { color: string; x: number; y: number };
};

type Layered = {
  /** "back" draws behind photos, "front" (default) on top, so stickers can overlap photos. */
  layer?: "back" | "front";
  opacity?: number;
};

/**
 * Decorations are drawn by the canvas renderer.
 * Positions are normalized (0–1); sizes are template base px.
 */
export type Decoration = Layered &
  (
    | { kind: "sparkle"; x: number; y: number; size: number; color: string }
    | { kind: "heart"; x: number; y: number; size: number; color: string; rotate?: number }
    | { kind: "dot"; x: number; y: number; size: number; color: string; glow?: number }
    | { kind: "star"; x: number; y: number; size: number; color: string; points?: number; rotate?: number; stroke?: string }
    | { kind: "line"; x1: number; y1: number; x2: number; y2: number; width: number; color: string; dash?: number[] }
    | {
        kind: "rect";
        x: number;
        y: number;
        w: number;
        h: number;
        color: string;
        /** Horizontal gradient fill, overrides `color`. */
        gradient?: string[];
        radius?: number;
        rotate?: number;
        stroke?: { color: string; width: number };
      }
    | { kind: "polygon"; points: [number, number][]; color: string; stroke?: { color: string; width: number } }
    | {
        /** Comic action burst with optional text, e.g. "POW!". */
        kind: "burst";
        x: number;
        y: number;
        size: number;
        spikes: number;
        color: string;
        stroke?: { color: string; width: number };
        rotate?: number;
        text?: string;
        textColor?: string;
        font?: FontId;
        textSize?: number;
      }
    | {
        /** Speech bubble; `tail` is the point the tail aims at. */
        kind: "bubble";
        x: number;
        y: number;
        w: number;
        h: number;
        tail: { x: number; y: number };
        color: string;
        stroke?: { color: string; width: number };
      }
    | {
        kind: "pattern";
        pattern:
          | "halftone"
          | "grid"
          | "scanlines"
          | "rays"
          | "ruled"
          | "stars"
          | "web"
          | "confetti"
          | "grain"
          | "checker"
          | "stripes"
          | "waves"
          | "scratches";
        color: string;
        /** Multi-colour patterns (confetti). */
        colors?: string[];
        /** Spacing in base px. */
        spacing: number;
        size?: number;
        /** Optional area (normalized); default is the whole canvas. */
        area?: NormalizedRect;
      }
    | { kind: "sprockets"; x: number; y1: number; y2: number; count: number; w: number; h: number; color: string; radius: number }
    | { kind: "pixelHeart"; x: number; y: number; size: number; color: string }
    | { kind: "flower"; x: number; y: number; size: number; color: string; center?: string; rotate?: number }
    | { kind: "balloon"; x: number; y: number; size: number; color: string }
    | { kind: "bunting"; x1: number; y1: number; x2: number; y2: number; count: number; size: number; colors: string[] }
    | { kind: "cloud"; x: number; y: number; size: number; color: string }
    | { kind: "rainbow"; x: number; y: number; size: number; colors: string[]; width: number }
    | { kind: "smiley"; x: number; y: number; size: number; color: string; rotate?: number }
    | { kind: "moon"; x: number; y: number; size: number; color: string; glow?: string }
    | {
        kind: "squiggle";
        x: number;
        y: number;
        w: number;
        amp: number;
        waves: number;
        color: string;
        width: number;
        rotate?: number;
      }
    | {
        kind: "label";
        /** `{date}` is replaced at render time. */
        text: string;
        x: number;
        y: number;
        size: number;
        font: FontId;
        weight?: number;
        align: TextAlign;
        letterSpacing: number;
        /** "auto" picks a readable ink colour for the current background. */
        color: string | "auto";
        rotate?: number;
        effect?: TextEffect;
      }
  );

/** Optional frame drawn behind every photo slot (e.g. polaroid paper). Units: template base px. */
export type SlotFrame = {
  padding: number;
  bottomPadding: number;
  color: string;
  radius: number;
  shadow: boolean;
};

export type PhotoStyle = {
  radius: number;
  /** Hard offset block behind each photo (Memphis / sticker look). */
  offsetShadow?: { x: number; y: number; color: string };
  border?: { width: number; color: string };
  glow?: { color: string; blur: number };
  shadow?: boolean;
};

export type TextArea = {
  area: NormalizedRect;
  /** Starting font size in template base px; it shrinks to fit the area. */
  fontSize: number;
  minFontSize: number;
  maxLines: number;
  effect?: TextEffect;
  uppercase?: boolean;
};

/**
 * How an uploaded design is layered with the photos.
 *  - "frame":      photos first, the (transparent) design on top. For PNGs with see-through holes.
 *  - "background": the design first, photos on top. For opaque PNG/JPG/WebP designs.
 */
export type CustomTemplateMode = "frame" | "background";

/** User-uploaded artwork that the renderer draws as a layer of the template. */
export type TemplateDesign = {
  /** Key into the in-memory design store (services/customTemplateStore). */
  imageId: string;
  mode: CustomTemplateMode;
  /** The uploaded image contains transparent pixels. */
  transparent: boolean;
};

export type PhotoTemplate = {
  id: string;
  name: string;
  /** Built-in category, or "custom" for a design the user uploaded. */
  category: TemplateCategory | "custom";
  /** Extra categories the template is listed under in the gallery filter. */
  alsoIn?: TemplateCategory[];
  description: string;
  width: number;
  height: number;
  photoCount: number;
  background: TemplateBackground;
  /** Representative solid colour (swatches, contrast, JPG fallback). */
  backgroundColor: string;
  /** Ink used for "auto" text on the template's own background. */
  ink?: string;
  slots: PhotoSlot[];
  photo: PhotoStyle;
  frame?: SlotFrame;
  decorations: Decoration[];
  text: TextArea;
  defaults: {
    text: string;
    font: FontId;
    align: TextAlign;
  };
  /** Search keywords (generic words only, no trademarks). */
  tags: string[];
  badge?: "new" | "popular";
  /** Gallery card art direction. */
  card: {
    /** Background of the card's artwork stage. */
    stage: string;
    /** Accent colour used for chips/selection details. */
    accent: string;
  };
  /** How the gallery preview is illustrated (until real photos exist). */
  preview?: { filter?: FilterId; people?: number[] };
  /** Uploaded artwork (custom templates only). */
  design?: TemplateDesign;
};

/** A photo slot of a custom template, in normalized (0–1) design coordinates. */
export type CustomSlot = NormalizedRect & { id: string };

export type CustomSlotLayout = "column" | "row" | "grid";

/**
 * Everything the custom template editor produces. Serialisable (no Blobs):
 * the image itself lives in memory and is referenced by `imageId`.
 */
export type CustomTemplateConfig = {
  /** In-memory design image. Empty after a page reload (uploads are never stored). */
  imageId: string;
  name: string;
  fileName: string;
  /** Design size in px. This is also the export size. */
  width: number;
  height: number;
  mode: CustomTemplateMode;
  transparent: boolean;
  /** Average colour of the design, used for "auto" caption ink. */
  tone: string;
  /** Photo N fills slot N. 1–4 slots. */
  slots: CustomSlot[];
  /** Composition area: the region auto-arrange lays the photos out in. */
  area: NormalizedRect;
  layout: CustomSlotLayout;
  /** Gap between arranged slots, as a fraction of the design's shorter side. */
  gap: number;
};

export type FilterId = "original" | "grayscale" | "vintage" | "warm" | "soft";

export type PhotoFilter = {
  id: FilterId;
  name: string;
  /** CSS/canvas filter string, used both for CSS thumbnails and ctx.filter. */
  css: string;
  /** Optional translucent colour wash drawn over each photo after the filter. */
  overlay?: { color: string; alpha: number };
};

export type FontId = "jakarta" | "caveat" | "serif" | "mono" | "comic" | "pixel" | "bold";

export type TextFont = {
  id: FontId;
  name: string;
  family: string;
  weight: number;
};

/** "template" means: use the template's own background colour. */
export type BackgroundValue = "template" | "transparent" | string;

export type CustomText = {
  content: string;
  font: FontId;
  align: TextAlign;
  /** Hex colour or "auto" (readable contrast against the background). */
  color: string | "auto";
};

export type CapturedPhoto = {
  id: string;
  blob: Blob;
  /** Object URL for thumbnails. Revoked by the BoothProvider when the photo is discarded. */
  url: string;
  width: number;
  height: number;
  capturedAt: number;
};

export type WorkflowStep = "landing" | "template" | "capture" | "edit" | "result";

export type StickerCollection = "superhero" | "anime" | "gaming" | "effects" | "cute" | "uploads";

export type StickerCharacter = {
  id: string;
  name: string;
  collection: StickerCollection;
  blurb: string;
};

/** One piece of sticker artwork (a character pose, an effect, or an upload). */
export type StickerAsset = {
  id: string;
  collection: StickerCollection;
  /** Character id the pose belongs to. */
  character: string;
  /** Pose / variant label, e.g. "Swing". For uploads: the file name. */
  pose: string;
  /** Local URL: /stickers/… for built-ins, blob: for uploads. */
  src: string;
  /** Intrinsic size; only the ratio matters. */
  width: number;
  height: number;
  featured?: boolean;
};

/** A sticker placed on the composition. All geometry is resolution independent. */
export type PlacedSticker = {
  uid: string;
  assetId: string;
  /** Centre, as a fraction of the composition width / height. */
  x: number;
  y: number;
  /** Sticker width as a fraction of the composition's shorter side. */
  size: number;
  /** Degrees, clockwise. */
  rotation: number;
  /** Mirrored horizontally. */
  flip: boolean;
};

export type EditorSettings = {
  filter: FilterId;
  background: BackgroundValue;
  text: CustomText;
  /** Bottom → top. The last sticker is drawn on top. */
  stickers: PlacedSticker[];
};

export type CameraErrorKind =
  | "unsupported"
  | "insecure-context"
  | "permission-denied"
  | "not-found"
  | "in-use"
  | "disconnected"
  | "unknown";

export type CameraError = {
  kind: CameraErrorKind;
  title: string;
  message: string;
};

export type ExportFormat = "png" | "jpeg";
