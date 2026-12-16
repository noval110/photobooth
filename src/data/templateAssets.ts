/**
 * Preview artwork mapping: template ID → optional local image in /public/templates.
 *
 * Every theme renders its own preview with the Canvas renderer (so a preview is
 * always available and always matches the real export). When you have finished
 * artwork, ideally a designed preview or officially LICENSED character art you
 * have the rights to use, drop the file into `public/templates/<category>/` and
 * register it here. The gallery will show the image and silently fall back to the
 * rendered preview if the file is missing or fails to load.
 *
 * Example:
 *   "web-hero": "/templates/superhero/web-hero.webp",
 *
 * Only add artwork that is original or that you are licensed to use.
 */
export const TEMPLATE_ARTWORK: Partial<Record<string, string>> = {
  // superhero
  // "web-hero": "/templates/superhero/web-hero.webp",
  // "dark-vigilante": "/templates/superhero/dark-vigilante.webp",
};

export function getTemplateArtwork(id: string): string | undefined {
  return TEMPLATE_ARTWORK[id];
}
