import type { FilterId, FontId, PhotoFilter, TextFont } from "../types";

export const FILTERS: PhotoFilter[] = [
  { id: "original", name: "Original", css: "none" },
  { id: "grayscale", name: "Grayscale", css: "grayscale(1) contrast(1.08)" },
  {
    id: "vintage",
    name: "Vintage",
    css: "sepia(0.45) contrast(1.05) saturate(0.9) brightness(1.03)",
    overlay: { color: "#F1D3A6", alpha: 0.1 },
  },
  {
    id: "warm",
    name: "Warm",
    css: "saturate(1.15) sepia(0.15) brightness(1.04)",
    overlay: { color: "#FFB27A", alpha: 0.08 },
  },
  {
    id: "soft",
    name: "Soft",
    css: "brightness(1.06) contrast(0.9) saturate(0.88)",
    overlay: { color: "#FBE5EA", alpha: 0.14 },
  },
];

export function getFilter(id: FilterId): PhotoFilter {
  return FILTERS.find((f) => f.id === id) ?? FILTERS[0];
}

export type BackgroundSwatch = { id: string; name: string; value: string };

export const BACKGROUND_SWATCHES: BackgroundSwatch[] = [
  { id: "white", name: "White", value: "#FFFFFF" },
  { id: "cream", name: "Cream", value: "#F6EFE3" },
  { id: "lavender", name: "Lavender", value: "#E4DDF3" },
  { id: "pink", name: "Pink", value: "#FBE5EA" },
];

export const TEXT_FONTS: TextFont[] = [
  { id: "jakarta", name: "Modern", family: "Plus Jakarta Sans Variable", weight: 700 },
  { id: "caveat", name: "Handwritten", family: "Caveat", weight: 600 },
  { id: "serif", name: "Elegant", family: "DM Serif Display", weight: 400 },
  { id: "mono", name: "Typewriter", family: "Space Mono", weight: 700 },
  { id: "comic", name: "Comic", family: "Bangers", weight: 400 },
  { id: "bold", name: "Neon", family: "Bungee", weight: 400 },
  { id: "pixel", name: "Pixel", family: "Press Start 2P", weight: 400 },
];

export function getFont(id: FontId): TextFont {
  return TEXT_FONTS.find((f) => f.id === id) ?? TEXT_FONTS[0];
}

export const TEXT_COLORS: { value: string; name: string }[] = [
  { value: "auto", name: "Auto contrast" },
  { value: "#24232A", name: "Ink" },
  { value: "#FFFFFF", name: "White" },
  { value: "#594A83", name: "Plum" },
  { value: "#8875C7", name: "Lavender" },
  { value: "#C95C7C", name: "Rose" },
  { value: "#E8262E", name: "Hero red" },
  { value: "#FFD23F", name: "Arcade yellow" },
  { value: "#2DE2E6", name: "Neon cyan" },
];

export const TEXT_MAX_LENGTH = 32;

export const COUNTDOWN_OPTIONS = [3, 5, 10] as const;
