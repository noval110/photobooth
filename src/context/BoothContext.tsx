import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { sanitizeStickers, STICKER_SIZE } from "../data/stickers";
import { getTemplateById } from "../data/templates";
import { buildCustomTemplate, CUSTOM_TEMPLATE_ID, sanitizeCustomConfig } from "../data/customTemplate";
import { COUNTDOWN_OPTIONS, TEXT_MAX_LENGTH } from "../data/editorOptions";
import { retainDesigns } from "../services/customTemplateStore";
import type {
  BackgroundValue,
  CapturedPhoto,
  CustomTemplateConfig,
  CustomText,
  EditorSettings,
  FilterId,
  PhotoTemplate,
  PlacedSticker,
  WorkflowStep,
} from "../types";

/** Photos per built-in theme. Custom templates use 1–4 (their slot count). */
export const DEFAULT_PHOTO_COUNT = 4;
const STORAGE_KEY = "angelicastudio:session:v1";

export type CameraStatus = "idle" | "requesting" | "ready" | "error";

export type CustomTemplateState = {
  /** Work in progress in the template editor (/custom). */
  draft: CustomTemplateConfig | null;
  /** The version in use: what "Use this template" saved. */
  saved: CustomTemplateConfig | null;
  /** The page was reloaded: uploaded designs only live in memory, so the image is gone. */
  lostOnReload: boolean;
};

export type BoothState = {
  templateId: string | null;
  /** One entry per photo slot of the current template. */
  photos: (CapturedPhoto | null)[];
  editor: EditorSettings;
  countdownDuration: number;
  currentStep: WorkflowStep;
  cameraStatus: CameraStatus;
  /** True when the page was reloaded after photos had been taken (photos live in memory only). */
  photosLostOnReload: boolean;
  custom: CustomTemplateState;
};

type Action =
  | { type: "selectTemplate"; templateId: string }
  | { type: "setPhoto"; index: number; photo: CapturedPhoto }
  | { type: "clearPhotos" }
  | { type: "setFilter"; filter: FilterId }
  | { type: "setBackground"; background: BackgroundValue }
  | { type: "setText"; text: Partial<CustomText> }
  | { type: "resetEditor" }
  | { type: "addSticker"; sticker: PlacedSticker }
  | { type: "updateSticker"; uid: string; patch: Partial<Omit<PlacedSticker, "uid" | "assetId">> }
  | { type: "removeSticker"; uid: string }
  | { type: "removeStickersByAsset"; assetId: string }
  | { type: "duplicateSticker"; uid: string; newUid: string }
  | { type: "moveStickerLayer"; uid: string; direction: 1 | -1 }
  | { type: "clearStickers" }
  | { type: "setCountdown"; seconds: number }
  | { type: "setStep"; step: WorkflowStep }
  | { type: "setCameraStatus"; status: CameraStatus }
  | { type: "setCustomDraft"; draft: CustomTemplateConfig | null }
  | { type: "saveCustomTemplate" }
  | { type: "removeCustomTemplate" }
  | { type: "resetSession" };

export function defaultEditorSettings(template: PhotoTemplate | null): EditorSettings {
  return {
    filter: "original",
    background: "template",
    text: {
      content: template?.defaults.text ?? "",
      font: template?.defaults.font ?? "jakarta",
      align: template?.defaults.align ?? "center",
      color: "auto",
    },
    stickers: [],
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function normalizeSticker(s: PlacedSticker): PlacedSticker {
  const rotation = ((((s.rotation + 180) % 360) + 360) % 360) - 180;
  return { ...s, x: clamp(s.x, 0, 1), y: clamp(s.y, 0, 1), size: clamp(s.size, STICKER_SIZE.min, STICKER_SIZE.max), rotation };
}

const emptyPhotos = (count = DEFAULT_PHOTO_COUNT) => Array.from({ length: count }, () => null);

/** Keeps photo N in slot N; trims or pads so there is exactly one entry per slot. */
function fitPhotos(photos: (CapturedPhoto | null)[], count: number) {
  if (photos.length === count) return photos;
  return Array.from({ length: count }, (_, i) => photos[i] ?? null);
}

/** Built-in theme, or the saved custom template (only while its image is in memory). */
function resolveTemplate(custom: CustomTemplateState, id: string | null): PhotoTemplate | null {
  if (id === CUSTOM_TEMPLATE_ID) return custom.saved?.imageId ? buildCustomTemplate(custom.saved) : null;
  return getTemplateById(id);
}

/** Editor settings for a newly chosen template: its text defaults, the user's colour/filter carry over. */
function editorFor(template: PhotoTemplate, current: EditorSettings): EditorSettings {
  const defaults = defaultEditorSettings(template);
  return {
    ...current,
    background: "template",
    text: { ...defaults.text, color: current.text.color },
    // Sticker positions/sizes are relative to the template, so a new template starts clean.
    stickers: [],
  };
}

function initialState(): BoothState {
  const base: BoothState = {
    templateId: null,
    photos: emptyPhotos(),
    editor: defaultEditorSettings(null),
    countdownDuration: 3,
    currentStep: "landing",
    cameraStatus: "idle",
    photosLostOnReload: false,
    custom: { draft: null, saved: null, lostOnReload: false },
  };
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<{
      templateId: string;
      editor: EditorSettings;
      countdownDuration: number;
      photoCount: number;
      custom: { draft?: unknown; saved?: unknown };
    }>;
    // Slot layouts survive a reload; the uploaded image never does (it is never stored).
    const draft = sanitizeCustomConfig(saved.custom?.draft);
    const savedCustom = sanitizeCustomConfig(saved.custom?.saved);
    const custom: CustomTemplateState = { draft: draft ?? savedCustom, saved: savedCustom, lostOnReload: !!(draft || savedCustom) };
    const countdownDuration = COUNTDOWN_OPTIONS.includes(saved.countdownDuration as 3) ? (saved.countdownDuration as number) : 3;

    const isCustom = saved.templateId === CUSTOM_TEMPLATE_ID && !!savedCustom;
    const template = isCustom ? null : getTemplateById(saved.templateId);
    if (!template && !isCustom) return { ...base, custom, countdownDuration };
    const editor = saved.editor ?? defaultEditorSettings(template);
    return {
      ...base,
      templateId: isCustom ? CUSTOM_TEMPLATE_ID : template!.id,
      photos: emptyPhotos(isCustom ? savedCustom!.slots.length : template!.photoCount),
      editor: {
        ...editor,
        text: { ...editor.text, content: editor.text.content.slice(0, TEXT_MAX_LENGTH) },
        // Only built-in artwork survives a reload (uploads live in memory).
        stickers: sanitizeStickers(editor.stickers),
      },
      countdownDuration,
      photosLostOnReload: (saved.photoCount ?? 0) > 0,
      custom,
    };
  } catch {
    return base;
  }
}

function reducer(state: BoothState, action: Action): BoothState {
  switch (action.type) {
    case "selectTemplate": {
      if (state.templateId === action.templateId) return state;
      const template = resolveTemplate(state.custom, action.templateId);
      if (!template) return state;
      return {
        ...state,
        templateId: template.id,
        photos: fitPhotos(state.photos, template.photoCount),
        editor: editorFor(template, state.editor),
      };
    }
    case "setPhoto": {
      if (action.index < 0 || action.index >= state.photos.length) return state;
      const photos = [...state.photos];
      photos[action.index] = action.photo;
      return { ...state, photos, photosLostOnReload: false };
    }
    case "clearPhotos":
      return { ...state, photos: emptyPhotos(state.photos.length), photosLostOnReload: false };
    case "setFilter":
      return { ...state, editor: { ...state.editor, filter: action.filter } };
    case "setBackground":
      return { ...state, editor: { ...state.editor, background: action.background } };
    case "setText": {
      const next = { ...state.editor.text, ...action.text };
      next.content = next.content.slice(0, TEXT_MAX_LENGTH);
      return { ...state, editor: { ...state.editor, text: next } };
    }
    case "resetEditor":
      return { ...state, editor: defaultEditorSettings(resolveTemplate(state.custom, state.templateId)) };
    case "addSticker":
      return { ...state, editor: { ...state.editor, stickers: [...state.editor.stickers, normalizeSticker(action.sticker)] } };
    case "updateSticker":
      return {
        ...state,
        editor: {
          ...state.editor,
          stickers: state.editor.stickers.map((s) => (s.uid === action.uid ? normalizeSticker({ ...s, ...action.patch }) : s)),
        },
      };
    case "removeSticker":
      return { ...state, editor: { ...state.editor, stickers: state.editor.stickers.filter((s) => s.uid !== action.uid) } };
    case "removeStickersByAsset":
      return { ...state, editor: { ...state.editor, stickers: state.editor.stickers.filter((s) => s.assetId !== action.assetId) } };
    case "duplicateSticker": {
      const index = state.editor.stickers.findIndex((s) => s.uid === action.uid);
      if (index === -1) return state;
      const src = state.editor.stickers[index];
      const copy = normalizeSticker({ ...src, uid: action.newUid, x: src.x + 0.05, y: src.y + 0.04 });
      const stickers = [...state.editor.stickers];
      stickers.splice(index + 1, 0, copy);
      return { ...state, editor: { ...state.editor, stickers } };
    }
    case "moveStickerLayer": {
      const stickers = [...state.editor.stickers];
      const i = stickers.findIndex((s) => s.uid === action.uid);
      const j = i + action.direction;
      if (i === -1 || j < 0 || j >= stickers.length) return state;
      [stickers[i], stickers[j]] = [stickers[j], stickers[i]];
      return { ...state, editor: { ...state.editor, stickers } };
    }
    case "clearStickers":
      return { ...state, editor: { ...state.editor, stickers: [] } };
    case "setCountdown":
      return { ...state, countdownDuration: action.seconds };
    case "setStep":
      return state.currentStep === action.step ? state : { ...state, currentStep: action.step };
    case "setCameraStatus":
      return state.cameraStatus === action.status ? state : { ...state, cameraStatus: action.status };
    case "setCustomDraft":
      return {
        ...state,
        custom: {
          ...state.custom,
          draft: action.draft,
          // A fresh upload resolves the "image cleared on reload" notice.
          lostOnReload: action.draft?.imageId ? false : state.custom.lostOnReload,
        },
      };
    case "saveCustomTemplate": {
      const draft = state.custom.draft;
      if (!draft?.imageId || draft.slots.length === 0) return state;
      const template = buildCustomTemplate(draft);
      const previous = state.custom.saved;
      // Re-saving the same design at the same size keeps the editor (stickers are relative to the size).
      const sameCanvas =
        state.templateId === CUSTOM_TEMPLATE_ID && previous?.imageId === draft.imageId && previous.width === draft.width && previous.height === draft.height;
      return {
        ...state,
        templateId: CUSTOM_TEMPLATE_ID,
        photos: fitPhotos(state.photos, template.photoCount),
        editor: sameCanvas ? state.editor : editorFor(template, state.editor),
        custom: { draft, saved: draft, lostOnReload: false },
      };
    }
    case "removeCustomTemplate": {
      const wasActive = state.templateId === CUSTOM_TEMPLATE_ID;
      return {
        ...state,
        templateId: wasActive ? null : state.templateId,
        photos: wasActive ? fitPhotos(state.photos, DEFAULT_PHOTO_COUNT) : state.photos,
        editor: wasActive ? defaultEditorSettings(null) : state.editor,
        custom: { draft: null, saved: null, lostOnReload: false },
      };
    }
    case "resetSession":
      // The uploaded design stays available for the next session in this tab.
      return {
        ...state,
        templateId: null,
        photos: emptyPhotos(),
        editor: defaultEditorSettings(null),
        currentStep: "template",
        photosLostOnReload: false,
      };
  }
}

type BoothContextValue = {
  state: BoothState;
  template: PhotoTemplate | null;
  /** The saved custom template, when its design is in memory. */
  customTemplate: PhotoTemplate | null;
  /** Photos the current template needs (its slot count). */
  photoCount: number;
  capturedCount: number;
  isComplete: boolean;
  selectTemplate: (templateId: string) => void;
  setPhoto: (index: number, photo: CapturedPhoto) => void;
  clearPhotos: () => void;
  setFilter: (filter: FilterId) => void;
  setBackground: (background: BackgroundValue) => void;
  setText: (text: Partial<CustomText>) => void;
  resetEditor: () => void;
  addSticker: (sticker: PlacedSticker) => void;
  updateSticker: (uid: string, patch: Partial<Omit<PlacedSticker, "uid" | "assetId">>) => void;
  removeSticker: (uid: string) => void;
  removeStickersByAsset: (assetId: string) => void;
  duplicateSticker: (uid: string, newUid: string) => void;
  moveStickerLayer: (uid: string, direction: 1 | -1) => void;
  clearStickers: () => void;
  setCountdown: (seconds: number) => void;
  setStep: (step: WorkflowStep) => void;
  setCameraStatus: (status: CameraStatus) => void;
  setCustomDraft: (draft: CustomTemplateConfig | null) => void;
  saveCustomTemplate: () => void;
  removeCustomTemplate: () => void;
  resetSession: () => void;
};

const BoothContext = createContext<BoothContextValue | null>(null);

export function BoothProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);

  // Persist only small, serialisable settings. Photos and uploaded designs (Blobs) stay in memory.
  const capturedCount = state.photos.filter(Boolean).length;
  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          templateId: state.templateId,
          editor: state.editor,
          countdownDuration: state.countdownDuration,
          // Remember that photos existed until new ones are taken, so repeated
          // reloads keep explaining why they're gone.
          photoCount: capturedCount || (state.photosLostOnReload ? 1 : 0),
          // Slot layouts only; the image is referenced by an id that dies with the tab.
          custom: { draft: state.custom.draft, saved: state.custom.saved },
        }),
      );
    } catch {
      /* storage unavailable (private mode, quota): the session still works in memory */
    }
  }, [state.templateId, state.editor, state.countdownDuration, capturedCount, state.photosLostOnReload, state.custom.draft, state.custom.saved]);

  // Revoke object URLs of photos that have been replaced or cleared.
  const livePhotos = useRef<Map<string, string>>(new Map());
  useEffect(() => {
    const current = new Map<string, string>();
    state.photos.forEach((p) => p && current.set(p.id, p.url));
    livePhotos.current.forEach((url, id) => {
      if (!current.has(id)) URL.revokeObjectURL(url);
    });
    livePhotos.current = current;
  }, [state.photos]);

  // Free uploaded designs (bitmaps + blob URLs) that neither the draft nor the saved template uses.
  const draftImage = state.custom.draft?.imageId;
  const savedImage = state.custom.saved?.imageId;
  useEffect(() => {
    retainDesigns([draftImage, savedImage]);
  }, [draftImage, savedImage]);

  const actions = useMemo(
    () => ({
      selectTemplate: (templateId: string) => dispatch({ type: "selectTemplate", templateId }),
      setPhoto: (index: number, photo: CapturedPhoto) => dispatch({ type: "setPhoto", index, photo }),
      clearPhotos: () => dispatch({ type: "clearPhotos" }),
      setFilter: (filter: FilterId) => dispatch({ type: "setFilter", filter }),
      setBackground: (background: BackgroundValue) => dispatch({ type: "setBackground", background }),
      setText: (text: Partial<CustomText>) => dispatch({ type: "setText", text }),
      resetEditor: () => dispatch({ type: "resetEditor" }),
      addSticker: (sticker: PlacedSticker) => dispatch({ type: "addSticker", sticker }),
      updateSticker: (uid: string, patch: Partial<Omit<PlacedSticker, "uid" | "assetId">>) => dispatch({ type: "updateSticker", uid, patch }),
      removeSticker: (uid: string) => dispatch({ type: "removeSticker", uid }),
      removeStickersByAsset: (assetId: string) => dispatch({ type: "removeStickersByAsset", assetId }),
      duplicateSticker: (uid: string, newUid: string) => dispatch({ type: "duplicateSticker", uid, newUid }),
      moveStickerLayer: (uid: string, direction: 1 | -1) => dispatch({ type: "moveStickerLayer", uid, direction }),
      clearStickers: () => dispatch({ type: "clearStickers" }),
      setCountdown: (seconds: number) => dispatch({ type: "setCountdown", seconds }),
      setStep: (step: WorkflowStep) => dispatch({ type: "setStep", step }),
      setCameraStatus: (status: CameraStatus) => dispatch({ type: "setCameraStatus", status }),
      setCustomDraft: (draft: CustomTemplateConfig | null) => dispatch({ type: "setCustomDraft", draft }),
      saveCustomTemplate: () => dispatch({ type: "saveCustomTemplate" }),
      removeCustomTemplate: () => dispatch({ type: "removeCustomTemplate" }),
      resetSession: () => dispatch({ type: "resetSession" }),
    }),
    [],
  );

  const savedCustom = state.custom.saved;
  const customTemplate = useMemo(() => (savedCustom?.imageId ? buildCustomTemplate(savedCustom) : null), [savedCustom]);

  const value = useMemo<BoothContextValue>(() => {
    const template = state.templateId === CUSTOM_TEMPLATE_ID ? customTemplate : getTemplateById(state.templateId);
    const photoCount = template?.photoCount ?? DEFAULT_PHOTO_COUNT;
    return {
      state,
      template,
      customTemplate,
      photoCount,
      capturedCount,
      isComplete: !!template && state.photos.length === photoCount && capturedCount === photoCount,
      ...actions,
    };
  }, [state, capturedCount, actions, customTemplate]);

  return <BoothContext.Provider value={value}>{children}</BoothContext.Provider>;
}

export function useBooth() {
  const ctx = useContext(BoothContext);
  if (!ctx) throw new Error("useBooth must be used inside <BoothProvider>");
  return ctx;
}

/** Marks the current workflow step for the page that calls it. */
export function useWorkflowStep(step: WorkflowStep) {
  const { setStep } = useBooth();
  useEffect(() => {
    setStep(step);
  }, [setStep, step]);
}
