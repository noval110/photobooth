import type { ComponentType, SVGProps } from "react";
import { BookOpen, Camera, Clapperboard, Disc3, Heart, LayoutGrid, MicVocal, PartyPopper, Zap } from "lucide-react";
import type { TemplateCategory } from "../../types";

export type CategoryIcon = ComponentType<SVGProps<SVGSVGElement> & { className?: string }>;

/** One icon per category, shared by the studio filter chips and the landing tiles. */
export const CATEGORY_ICONS: Record<TemplateCategory | "all", CategoryIcon> = {
  all: LayoutGrid,
  superhero: Zap,
  kpop: MicVocal,
  anime: BookOpen,
  y2k: Disc3,
  vintage: Camera,
  kawaii: Heart,
  cinematic: Clapperboard,
  seasonal: PartyPopper,
};
