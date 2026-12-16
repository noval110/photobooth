import type { PhotoTemplate, TemplateCategory } from "../types";
import { ANIME } from "./themes/anime";
import { CINEMATIC } from "./themes/cinematic";
import { KAWAII } from "./themes/kawaii";
import { KPOP } from "./themes/kpop";
import { SEASONAL } from "./themes/seasonal";
import { SUPERHERO } from "./themes/superhero";
import { VINTAGE } from "./themes/vintage";
import { Y2K } from "./themes/y2k";

/**
 * Every theme is a full PhotoTemplate (id, size, 4 normalized slots, background,
 * decorations, caption area…), so the camera, editor and Canvas renderer work
 * with all of them unchanged. Theme definitions live in ./themes/<category>.ts.
 */
export const TEMPLATES: PhotoTemplate[] = [...SUPERHERO, ...KPOP, ...ANIME, ...Y2K, ...VINTAGE, ...KAWAII, ...CINEMATIC, ...SEASONAL];

export type CategoryMeta = {
  id: TemplateCategory;
  label: string;
  short: string;
  color: string;
  /** One-line pitch shown on landing tiles. */
  tagline: string;
};

export const CATEGORIES: CategoryMeta[] = [
  { id: "superhero", label: "Superhero", short: "Hero", color: "#D7263D", tagline: "Comic covers, noir rooftops and cosmic portholes." },
  { id: "kpop", label: "K-Pop & Idol", short: "K-Pop", color: "#FF4FA3", tagline: "Photocards, backstage passes, concert stubs." },
  { id: "anime", label: "Anime & Manga", short: "Anime", color: "#6A4C93", tagline: "Screentone panels and school-day notebooks." },
  { id: "y2k", label: "Y2K Aesthetic", short: "Y2K", color: "#B04DDB", tagline: "Chrome, digicams and dial-up desktops." },
  { id: "vintage", label: "Vintage & Retro", short: "Vintage", color: "#B5783A", tagline: "Film rolls, Polaroids and 90s Memphis." },
  { id: "kawaii", label: "Cute & Kawaii", short: "Kawaii", color: "#FF7AB6", tagline: "Diaries, sticker books and pastel clouds." },
  { id: "cinematic", label: "Dark & Cinematic", short: "Cinematic", color: "#2B2B33", tagline: "Letterbox scenes, gothic arches, gold titles." },
  { id: "seasonal", label: "Seasonal & Special", short: "Seasonal", color: "#2E9E6A", tagline: "Birthdays, graduations, summer and Christmas." },
];

export const TEMPLATE_CATEGORIES: { id: TemplateCategory | "all"; label: string }[] = [
  { id: "all", label: "All Themes" },
  ...CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
];

/** Uploaded designs. Not a gallery filter, but labelled like a category wherever a template is shown. */
export const CUSTOM_CATEGORY: Omit<CategoryMeta, "id"> & { id: "custom" } = {
  id: "custom",
  label: "Your design",
  short: "Custom",
  color: "#594A83",
  tagline: "Upload your own frame and choose where the photos go.",
};

export const CATEGORY_LABEL = Object.fromEntries([...CATEGORIES, CUSTOM_CATEGORY].map((c) => [c.id, c.label])) as Record<
  TemplateCategory | "custom",
  string
>;

export const CATEGORY_META = {
  ...(Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<TemplateCategory, CategoryMeta>),
  custom: CUSTOM_CATEGORY,
};

export function isTemplateCategory(value: string | null | undefined): value is TemplateCategory {
  return !!value && CATEGORIES.some((c) => c.id === value);
}

export function getTemplateById(id: string | null | undefined): PhotoTemplate | null {
  if (!id) return null;
  return TEMPLATES.find((t) => t.id === id) ?? null;
}

export function templateMatchesCategory(template: PhotoTemplate, category: TemplateCategory | "all") {
  if (category === "all") return true;
  if (template.category === "custom") return false;
  return template.category === category || (template.alsoIn?.includes(category) ?? false);
}

/** Case- and accent-insensitive search over name, category, description and tags. */
export function templateMatchesQuery(template: PhotoTemplate, query: string) {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "");
  const terms = norm(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = norm(
    [template.name, CATEGORY_LABEL[template.category], template.description, ...template.tags].join(" "),
  );
  return terms.every((t) => haystack.includes(t));
}

/** Aspect ratio (width / height) of a template's photo slot in real pixels. */
export function slotAspect(template: PhotoTemplate, index = 0) {
  const s = template.slots[index] ?? template.slots[0];
  return (s.width * template.width) / (s.height * template.height);
}

export type Collection = {
  id: string;
  title: string;
  blurb: string;
  category: TemplateCategory;
  templateIds: string[];
  /** Visual composition used by the featured card. */
  layout: "fan" | "row" | "stack";
};

export const FEATURED_COLLECTIONS: Collection[] = [
  {
    id: "superhero-universe",
    title: "Superhero Universe",
    blurb: "Comic covers, noir posters and cosmic portholes.",
    category: "superhero",
    templateIds: ["web-hero", "dark-vigilante", "cosmic-guardian"],
    layout: "fan",
  },
  {
    id: "y2k-collection",
    title: "Y2K Collection",
    blurb: "Chrome, digicams and dial-up desktops.",
    category: "y2k",
    templateIds: ["chrome-dreams", "pink-digital", "cyber-pop"],
    layout: "row",
  },
  {
    id: "kpop-collection",
    title: "K-Pop Collection",
    blurb: "Photocards, passes and concert stubs.",
    category: "kpop",
    templateIds: ["idol-night", "backstage-pass", "fan-club"],
    layout: "stack",
  },
];
