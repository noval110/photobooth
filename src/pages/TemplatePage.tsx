import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { SearchX } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/common/Button";
import { EmptyState } from "../components/common/StatePanel";
import { CustomTemplateCard } from "../components/custom/CustomTemplateCard";
import { FlowHeader } from "../components/layout/FlowHeader";
import { PageContainer } from "../components/layout/PageContainer";
import { CategoryNav } from "../components/template/CategoryNav";
import { FeaturedCollections } from "../components/template/FeaturedCollections";
import { SelectionBar } from "../components/template/SelectionBar";
import { ThemeArtwork } from "../components/template/ThemeArtwork";
import { ThemeCard, themeShape } from "../components/template/ThemeCard";
import { ThemeSearch } from "../components/template/ThemeSearch";
import { useBooth, useWorkflowStep } from "../context/BoothContext";
import { CUSTOM_TEMPLATE_ID } from "../data/customTemplate";
import {
  CATEGORY_META,
  getTemplateById,
  isTemplateCategory,
  TEMPLATE_CATEGORIES,
  TEMPLATES,
  templateMatchesCategory,
  templateMatchesQuery,
} from "../data/templates";
import type { PhotoTemplate, TemplateCategory } from "../types";

const HERO_PICKS = ["idol-night", "web-hero", "chrome-dreams"].map(getTemplateById).filter((t): t is PhotoTemplate => !!t);

/** Column count of the gallery grid (grid-cols-2 / md:grid-cols-3 / xl:grid-cols-4). */
function useGalleryColumns() {
  const read = () => (window.matchMedia("(min-width: 80rem)").matches ? 4 : window.matchMedia("(min-width: 48rem)").matches ? 3 : 2);
  const [cols, setCols] = useState(read);
  useEffect(() => {
    const queries = [window.matchMedia("(min-width: 80rem)"), window.matchMedia("(min-width: 48rem)")];
    const onChange = () => setCols(read());
    queries.forEach((q) => q.addEventListener("change", onChange));
    return () => queries.forEach((q) => q.removeEventListener("change", onChange));
  }, []);
  return cols;
}

/**
 * Orders cards so each grid row fills before the next begins: wide (2-column) cards
 * don't leave holes. This is what `grid-auto-flow: dense` does visually, but done in
 * the data so DOM order (and keyboard order) matches what's on screen.
 */
function packRows(items: PhotoTemplate[], cols: number) {
  const span = (t: PhotoTemplate) => (themeShape(t) === "wide" ? 2 : 1);
  const queue = [...items];
  const out: PhotoTemplate[] = [];
  while (queue.length) {
    const spans = queue.slice(0, 8).map(span);
    // Prefer the earliest set of cards that fills the row exactly; otherwise first-fit.
    const row = exactRow(spans, cols) ?? firstFit(spans, cols);
    out.push(...row.map((i) => queue[i]));
    for (const i of [...row].reverse()) queue.splice(i, 1);
  }
  return out;
}

/** Earliest (in list order) indices whose spans sum to exactly `cols`, or null. */
function exactRow(spans: number[], cols: number): number[] | null {
  const path: number[] = [];
  const search = (start: number, free: number): boolean => {
    if (free === 0) return true;
    for (let i = start; i < spans.length; i++) {
      if (spans[i] > free) continue;
      path.push(i);
      if (search(i + 1, free - spans[i])) return true;
      path.pop();
    }
    return false;
  };
  return search(0, cols) ? path : null;
}

function firstFit(spans: number[], cols: number): number[] {
  const picked: number[] = [];
  let free = cols;
  spans.forEach((s, i) => {
    if (s <= free) {
      picked.push(i);
      free -= s;
    }
  });
  return picked.length ? picked : [0];
}

/** Hero decoration: three prints spilled on the table plus a couple of stickers. */
function HeroArt() {
  const [a, b, c] = HERO_PICKS;
  return (
    <div className="relative hidden h-[300px] w-[380px] shrink-0 lg:block" aria-hidden>
      <div className="absolute top-6 left-2 w-[150px] -rotate-[9deg]">
        <ThemeArtwork template={a} renderWidth={300} className="rounded-[4px] shadow-print" />
      </div>
      <div className="absolute top-0 right-6 z-10 w-[180px] rotate-[6deg]">
        <ThemeArtwork template={b} renderWidth={360} className="rounded-[4px] shadow-[0_24px_40px_-18px_rgb(36_35_42/0.5)]" />
      </div>
      <div className="absolute right-[38%] bottom-[-120px] h-[300px] -rotate-[3deg]" style={{ aspectRatio: "1 / 3" }}>
        <ThemeArtwork template={c} renderWidth={160} className="rounded-[3px] shadow-print" />
      </div>
      <span className="absolute top-[54%] left-0 z-20 -rotate-12 rounded-lg bg-ink px-2.5 py-1 font-comic text-[18px] tracking-wider text-[#FFD93B]">POW!</span>
      <svg viewBox="0 0 24 24" className="absolute top-[-6px] left-[42%] size-8 text-blush">
        <path d="M12 0c.9 6.4 5.6 11.1 12 12-6.4.9-11.1 5.6-12 12-.9-6.4-5.6-11.1-12-12C6.4 11.1 11.1 6.4 12 0Z" fill="currentColor" />
      </svg>
    </div>
  );
}

export function TemplatePage() {
  useWorkflowStep("template");
  const { state, template, customTemplate, selectTemplate, removeCustomTemplate } = useBooth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const galleryRef = useRef<HTMLElement>(null);

  // Category and search live in the URL, so filters survive back/forward and can be shared.
  const rawCategory = params.get("category");
  const category: TemplateCategory | "all" = isTemplateCategory(rawCategory) ? rawCategory : "all";
  // The search box owns its text locally (typing must never wait on a router
  // transition); the URL follows shortly after, and filtering uses a deferred copy.
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const deferredQuery = useDeferredValue(query);

  const update = useCallback(
    (next: { category?: TemplateCategory | "all"; q?: string }) => {
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (next.category !== undefined) {
            if (next.category === "all") p.delete("category");
            else p.set("category", next.category);
          }
          if (next.q !== undefined) {
            if (next.q) p.set("q", next.q);
            else p.delete("q");
          }
          return p;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  useEffect(() => {
    if ((params.get("q") ?? "") === query) return;
    const timer = window.setTimeout(() => update({ q: query }), 250);
    return () => window.clearTimeout(timer);
  }, [query, params, update]);

  const searched = useMemo(() => TEMPLATES.filter((t) => templateMatchesQuery(t, deferredQuery)), [deferredQuery]);
  const visible = useMemo(() => searched.filter((t) => templateMatchesCategory(t, category)), [searched, category]);
  const columns = useGalleryColumns();
  const ordered = useMemo(() => packRows(visible, columns), [visible, columns]);
  const counts = useMemo(() => {
    const result = {} as Record<TemplateCategory | "all", number>;
    for (const c of TEMPLATE_CATEGORIES) result[c.id] = searched.filter((t) => templateMatchesCategory(t, c.id)).length;
    return result;
  }, [searched]);

  const exploreCollection = (c: TemplateCategory) => {
    setQuery("");
    update({ category: c, q: "" });
    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    requestAnimationFrame(() => galleryRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" }));
  };

  const heading = category === "all" ? "All themes" : CATEGORY_META[category].label;
  const showFeatured = category === "all" && !deferredQuery;

  return (
    <div className="flex min-h-dvh flex-col">
      <FlowHeader step={0} back={{ to: "/", label: "Home" }} />
      <main className="flex-1 pb-36">
        {/* -------------------------------------------------------------- Hero */}
        <section className="overflow-hidden border-b border-line">
          <PageContainer className="flex items-center justify-between gap-10 pt-10 pb-12 sm:pt-12 lg:pb-10">
            <div className="max-w-xl">
              <p className="font-hand text-[26px] leading-none font-semibold text-plum">character & theme studio</p>
              <h1 className="mt-2 text-[clamp(2.6rem,6vw,4.5rem)] leading-[0.92] font-extrabold tracking-[-0.05em]">Find your style.</h1>
              <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
                Discover creative themes and turn your moments into something unforgettable. Pick a character, explore a
                theme, and make your own photo story.
              </p>
              <div className="mt-6">
                <ThemeSearch value={query} onChange={setQuery} />
              </div>
            </div>
            <HeroArt />
          </PageContainer>
        </section>

        {/* ------------------------------------------------- Category navigation */}
        <div className="sticky top-[65px] z-20 border-b border-line bg-canvas/90 pt-3 pb-1 backdrop-blur-md">
          <PageContainer>
            <CategoryNav value={category} counts={counts} onChange={(c) => update({ category: c })} />
          </PageContainer>
        </div>

        <PageContainer>
          {/* Bring-your-own-design entry point: always available, whatever the filter. */}
          <div className="pt-8 sm:pt-10">
            <CustomTemplateCard
              template={customTemplate}
              lost={!customTemplate ? state.custom.saved : null}
              selected={state.templateId === CUSTOM_TEMPLATE_ID && !!customTemplate}
              onSelect={() => selectTemplate(CUSTOM_TEMPLATE_ID)}
              onRemove={removeCustomTemplate}
            />
          </div>

          {showFeatured && (
            <div className="pt-10">
              <FeaturedCollections onExplore={exploreCollection} />
            </div>
          )}

          {/* ------------------------------------------------------- Gallery */}
          <section ref={galleryRef} aria-labelledby="gallery-heading" className="scroll-mt-36 pt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="gallery-heading" className="text-[24px] leading-tight font-extrabold tracking-[-0.03em] sm:text-[28px]">
                {heading}
              </h2>
              <p className="text-[14px] text-ink-soft" aria-live="polite">
                {visible.length} {visible.length === 1 ? "theme" : "themes"}
                {query && (
                  <>
                    {" "}
                    for “<span className="font-semibold text-ink">{query}</span>”
                  </>
                )}
              </p>
            </div>

            {visible.length > 0 ? (
              <div
                role="radiogroup"
                aria-labelledby="gallery-heading"
                className="mt-6 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4"
              >
                {ordered.map((t, i) => (
                  <ThemeCard key={t.id} template={t} index={i} selected={t.id === template?.id} onSelect={selectTemplate} />
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-[28px] border border-dashed border-line bg-surface">
                <EmptyState
                  icon={<SearchX className="size-5" />}
                  title="No themes match that"
                  description={
                    <>
                      Nothing for “{query}”{category !== "all" ? ` in ${CATEGORY_META[category].label}` : ""}. Try “hero”,
                      “idol”, “retro” or “cute”.
                    </>
                  }
                  actions={
                    <>
                      <Button variant="secondary" onClick={() => setQuery("")}>
                        Clear search
                      </Button>
                      {category !== "all" && <Button onClick={() => update({ category: "all" })}>Show all themes</Button>}
                    </>
                  }
                />
              </div>
            )}
          </section>
        </PageContainer>
      </main>

      <SelectionBar template={template} onContinue={() => navigate("/booth", { viewTransition: true })} />
    </div>
  );
}
