import type { CSSProperties } from "react";
import { ArrowRight, Camera, Download, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { LinkButton } from "../components/common/Button";
import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";
import { PageContainer } from "../components/layout/PageContainer";
import { Ticker } from "../components/layout/Ticker";
import { ThemeUniverses } from "../components/landing/ThemeUniverses";
import { TemplateRail } from "../components/template/TemplateRail";
import { ThemeArtwork } from "../components/template/ThemeArtwork";
import { useBooth, useWorkflowStep } from "../context/BoothContext";
import { CATEGORIES, getTemplateById, TEMPLATES } from "../data/templates";
import type { PhotoTemplate } from "../types";
import { timestampedFilename } from "../utils/imageUtils";

const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);

function must(id: string): PhotoTemplate {
  const t = getTemplateById(id);
  if (!t) throw new Error(`Unknown template ${id}`);
  return t;
}

const hero = must("web-hero");
const cyber = must("cyber-pop");
const idol = must("fan-club");
const film = must("film-roll");
const manga = must("manga-panel");
/** Crowd favourites and new drops (every one carries a Popular/New badge), ordered so universes alternate. */
const RAIL = [
  "web-hero",
  "idol-night",
  "chrome-dreams",
  "manga-panel",
  "dark-vigilante",
  "backstage-pass",
  "film-roll",
  "chibi-world",
  "noir-film",
  "sticker-book",
  "cyber-pop",
  "pink-diary",
  "cosmic-guardian",
  "birthday-party",
]
  .map(getTemplateById)
  .filter((t): t is PhotoTemplate => !!t);

/** A strip of washi tape. Pure decoration. */
function Tape({ className, color }: { className: string; color: string }) {
  return <span aria-hidden className={`absolute z-20 h-6 w-20 opacity-85 ${className}`} style={{ backgroundColor: color }} />;
}

type FanVars = CSSProperties & { "--r0": string; "--r1": string; "--tx"?: string; "--ty"?: string };

/** Photos spilled on a table; they spread further apart as you scroll (CSS scroll timeline). */
function HeroStack() {
  const item = (vars: FanVars) => ({ ...vars, rotate: vars["--r0"] });
  return (
    <div className="hero-fan relative mx-auto h-[440px] w-full max-w-[560px] sm:h-[560px] lg:h-[620px]" aria-hidden>
      <div data-fan className="absolute top-[12%] left-[0%] h-[74%]" style={item({ "--r0": "-10deg", "--r1": "-17deg", "--tx": "-28px", "--ty": "10px", aspectRatio: "1 / 3" })}>
        <ThemeArtwork template={cyber} renderWidth={300} className="rounded-[4px] shadow-print" />
      </div>
      <div data-fan className="absolute top-[8%] right-[0%] h-[76%]" style={item({ "--r0": "8deg", "--r1": "15deg", "--tx": "28px", "--ty": "6px", aspectRatio: "1 / 3" })}>
        <ThemeArtwork template={idol} renderWidth={300} className="rounded-[4px] shadow-print" />
      </div>
      <div data-fan className="absolute top-[4%] left-[18%] z-10 w-[64%]" style={item({ "--r0": "-2deg", "--r1": "-5deg", "--ty": "-24px", aspectRatio: "4 / 5" })}>
        <Tape className="-top-3 left-1/2 -translate-x-1/2 -rotate-3" color="#F3B8C6" />
        <ThemeArtwork template={hero} renderWidth={720} className="rounded-[4px] shadow-[0_30px_60px_-28px_rgb(36_35_42/0.55)]" />
      </div>
      <div data-fan className="absolute right-[4%] bottom-[0%] z-20 h-[40%]" style={item({ "--r0": "12deg", "--r1": "20deg", "--tx": "18px", "--ty": "18px", aspectRatio: "1 / 3" })}>
        <ThemeArtwork template={film} renderWidth={200} className="rounded-[3px] shadow-print" />
      </div>
      <div data-fan className="absolute top-[58%] left-[-5%] z-20 w-[28%]" style={item({ "--r0": "-9deg", "--r1": "-15deg", "--tx": "-22px", "--ty": "14px", aspectRatio: `${manga.width} / ${manga.height}` })}>
        <Tape className="-top-2.5 left-1/2 w-14 -translate-x-1/2 rotate-6" color="#BFD7FF" />
        <ThemeArtwork template={manga} renderWidth={260} className="rounded-[3px] shadow-print" />
      </div>
      {/* Handwritten note + hand-drawn arrow */}
      <div className="absolute bottom-[0%] left-[36%] z-20 flex items-end gap-1">
        <p className="-rotate-6 font-hand text-[22px] leading-[0.95] font-semibold text-plum sm:text-[30px]">
          printed by you,
          <br />
          in your browser
        </p>
        <svg viewBox="0 0 80 60" className="mb-6 hidden h-12 w-16 text-plum sm:block" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M4 52C22 50 46 38 62 12" />
          <path d="M50 14l13-3 2 13" />
        </svg>
      </div>
    </div>
  );
}

const STEP_PICKS = [must("cosmic-guardian"), must("fan-club"), must("cyber-pop")];

const STEPS = [
  {
    title: "Choose your universe",
    body: "Superheroes, idols, manga, Y2K, film, kawaii, noir and party themes. 32 looks, each built for four photos.",
    visual: "templates",
  },
  {
    title: "Strike four poses",
    body: "A countdown before each shot, a flash when it lands. Retake any photo you don't love.",
    visual: "countdown",
  },
  {
    title: "Style it & save it",
    body: "Filters, colours and a caption, then a full-resolution PNG or JPG straight to your downloads.",
    visual: "file",
  },
] as const;

function StepVisual({ kind }: { kind: (typeof STEPS)[number]["visual"] }) {
  if (kind === "templates") {
    return (
      <div className="relative h-28 w-40" aria-hidden>
        {STEP_PICKS.map((t, i) => (
          <div
            key={t.id}
            className="absolute top-0 h-28 shadow-print"
            style={{ left: `${i * 34}px`, rotate: `${(i - 1) * 9}deg`, aspectRatio: "1 / 3" }}
          >
            <ThemeArtwork template={t} renderWidth={90} className="rounded-[2px]" />
          </div>
        ))}
      </div>
    );
  }
  if (kind === "countdown") {
    return (
      <div className="relative flex size-28 items-center justify-center" aria-hidden>
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r="44" fill="none" stroke="var(--color-line)" strokeWidth="6" />
          <circle cx="50" cy="50" r="44" fill="none" stroke="var(--color-plum)" strokeWidth="6" strokeDasharray="276" strokeDashoffset="92" strokeLinecap="round" />
        </svg>
        <span className="font-display text-[52px] leading-none font-extrabold text-ink">3</span>
      </div>
    );
  }
  return (
    <div className="flex h-28 items-center" aria-hidden>
      <div className="flex -rotate-3 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-soft">
        <span className="flex size-10 items-center justify-center rounded-xl bg-blush-soft text-plum">
          <Download className="size-5" />
        </span>
        <span>
          <span className="block text-[13px] font-semibold text-ink">{timestampedFilename("png", new Date(2026, 10, 23, 19, 30, 4))}</span>
          <span className="block text-[12px] text-ink-soft">1600 × 4800 · PNG</span>
        </span>
      </div>
    </div>
  );
}

export function HomePage() {
  useWorkflowStep("landing");
  const { selectTemplate } = useBooth();
  const navigate = useNavigate();

  const startWith = (id: string) => {
    selectTemplate(id);
    navigate("/booth", { viewTransition: true });
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="flex-1">
        {/* ------------------------------------------------------------ Hero */}
        <section className="relative overflow-hidden">
          <PageContainer className="grid items-center gap-6 pt-12 pb-10 sm:pt-16 lg:grid-cols-[1.08fr_1fr] lg:gap-6 lg:pt-20 lg:pb-16">
            <div className="animate-rise-in relative z-10">
              <p className="inline-flex -rotate-2 items-center gap-2 rounded-full bg-ink py-1.5 pr-3.5 pl-1.5 text-[12px] font-semibold text-canvas shadow-soft">
                <span className="rounded-full bg-blush px-2 py-0.5 font-comic text-[13px] tracking-wider text-ink">NEW</span>
                32 themes: heroes, idols, anime & more
              </p>
              <h1 className="mt-7 text-[clamp(3rem,7.4vw,6.4rem)] leading-[0.9] font-extrabold tracking-[-0.05em]">
                Your moments deserve a little{" "}
                <span className="relative inline-block whitespace-nowrap text-plum">
                  magic.
                  <svg
                    viewBox="0 0 300 120"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute -top-[18%] -left-[8%] h-[136%] w-[116%] text-blush"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                    aria-hidden
                  >
                    <path d="M240 18C180 2 60 4 22 38c-30 28 10 66 110 70 96 4 168-22 160-56-6-26-70-40-150-34" />
                  </svg>
                </span>
              </h1>
              <p className="mt-7 max-w-[30rem] text-[17px] leading-relaxed text-ink-soft sm:text-[18px]">
                Capture your favorite moments and turn them into beautiful photo strips. Just your webcam, four poses
                and about a minute.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <LinkButton to="/templates" size="lg" icon={<Camera className="size-[18px]" aria-hidden />} className="h-14 px-8 text-base">
                  Start Photobooth
                </LinkButton>
                <LinkButton to="/#themes" size="lg" variant="ghost" iconRight={<ArrowRight className="size-4" aria-hidden />} className="h-14">
                  Explore themes
                </LinkButton>
              </div>
              <dl className="mt-12 flex gap-8 border-t border-line pt-6 sm:gap-12">
                {[
                  ["4", "shots per strip"],
                  [String(TEMPLATES.length), "themes"],
                  ["0", "uploads, ever"],
                ].map(([n, label]) => (
                  <div key={label} className="flex flex-col-reverse">
                    <dt className="mt-1.5 text-[13px] text-ink-soft">{label}</dt>
                    <dd className="font-display text-[34px] leading-none font-extrabold tracking-tight text-ink">{n}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <HeroStack />
          </PageContainer>
        </section>

        <Ticker />

        {/* ------------------------------------------------------- Universes */}
        <section id="themes" aria-labelledby="themes-heading" className="scroll-mt-24 pt-16 pb-6 sm:pt-24">
          <PageContainer>
            <div className="reveal flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-hand text-[26px] leading-none font-semibold text-plum">character & theme studio</p>
                <h2 id="themes-heading" className="mt-2 max-w-2xl text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[0.95] font-extrabold tracking-[-0.045em]">
                  {numberWord(CATEGORIES.length)} universes.
                  <br />
                  <span className="text-ink-soft">{TEMPLATES.length} ways to pose.</span>
                </h2>
              </div>
              <p className="max-w-sm text-[16px] leading-relaxed text-ink-soft">
                Comic heroes, idol photocards, manga pages, chrome Y2K, film rolls, sticker books, noir posters and party
                themes. Open a universe to see all of its looks.
              </p>
            </div>
            <div className="mt-10">
              <ThemeUniverses />
            </div>
          </PageContainer>
        </section>

        {/* ------------------------------------------------------ Favourites */}
        <section id="favourites" aria-labelledby="favourites-heading" className="scroll-mt-24 px-2 pt-14 sm:px-3">
          <div className="rounded-[36px] bg-ink py-16 text-white sm:rounded-[48px] sm:py-24">
            <PageContainer>
              <div className="reveal flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <h2 id="favourites-heading" className="max-w-xl text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[0.95] font-extrabold tracking-[-0.045em] text-white">
                  Pick your <span className="font-comic font-normal tracking-wide text-[#FFD93B]">vibe.</span>
                </h2>
                <p className="max-w-sm text-[16px] leading-relaxed text-white/60">
                  Crowd favourites and the newest drops. Tap one and you're straight in the booth with it.
                </p>
              </div>
              <div className="mt-10">
                <TemplateRail templates={RAIL} onStart={startWith} total={TEMPLATES.length} label="Popular and new themes" />
              </div>
            </PageContainer>
          </div>
        </section>

        {/* ---------------------------------------------------- How it works */}
        <section id="how-it-works" className="scroll-mt-24 py-20 sm:py-28">
          <PageContainer className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 className="reveal text-[clamp(2.2rem,4.6vw,3.75rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">
                Three steps.
                <br />
                <span className="text-ink-soft">About a minute.</span>
              </h2>
              <p className="reveal mt-5 max-w-sm text-[16px] leading-relaxed text-ink-soft">
                No account, no app, no waiting for prints. Just you, your webcam and a countdown.
              </p>
            </div>
            <ol className="flex flex-col">
              {STEPS.map((step, i) => (
                <li
                  key={step.title}
                  className="reveal grid gap-6 border-t border-line py-10 first:border-t-0 first:pt-0 sm:grid-cols-[1fr_auto] sm:items-center"
                >
                  <div>
                    <span className="font-comic text-[22px] tracking-wider text-lavender">STEP 0{i + 1}</span>
                    <h3 className="mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.03em] sm:text-[32px]">{step.title}</h3>
                    <p className="mt-2 max-w-md text-[16px] leading-relaxed text-ink-soft">{step.body}</p>
                  </div>
                  <StepVisual kind={step.visual} />
                </li>
              ))}
            </ol>
          </PageContainer>
        </section>

        {/* ------------------------------------------------- About / privacy */}
        <section id="about" className="scroll-mt-24 px-2 pb-20 sm:px-3 sm:pb-28">
          <div className="reveal relative overflow-hidden rounded-[36px] bg-plum text-white sm:rounded-[48px]">
            <PageContainer className="grid gap-10 py-14 sm:py-20 md:grid-cols-[1fr_auto] md:items-center">
              <div className="relative z-10">
                <h2 className="max-w-2xl text-[clamp(2.2rem,5vw,4rem)] leading-[0.98] font-extrabold tracking-[-0.045em] text-white">
                  Made on your device.
                  <br />
                  <span className="text-blush">Kept on your device.</span>
                </h2>
                <p className="mt-6 max-w-lg text-[16px] leading-relaxed text-white/75">
                  The camera feed, your four photos and the final strip are processed right here in the browser and are
                  never uploaded. The camera turns off the moment you leave the studio. Close the tab and it's all gone.
                </p>
                <ul className="mt-8 flex flex-wrap gap-2">
                  {["No account", "No email", "No cloud", "Camera off when you leave"].map((t) => (
                    <li key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-[13px] font-medium">
                      <ShieldCheck className="size-3.5 text-blush" aria-hidden />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative flex flex-col items-start md:items-center" aria-hidden>
                <p className="font-display text-[clamp(8rem,18vw,13rem)] leading-[0.8] font-extrabold tracking-[-0.06em] text-white/12">0</p>
                <p className="-mt-4 -rotate-3 font-hand text-[30px] leading-none font-semibold text-blush">uploads. ever.</p>
              </div>
            </PageContainer>
          </div>
        </section>

        {/* ------------------------------------------------------- Final CTA */}
        <section className="pb-20 sm:pb-24">
          <PageContainer className="reveal flex flex-col items-center text-center">
            <p className="font-hand text-[30px] font-semibold text-plum">ready when you are</p>
            <h2 className="mt-1 text-[clamp(2.4rem,6vw,4.75rem)] leading-[0.95] font-extrabold tracking-[-0.05em]">
              Step into the booth.
            </h2>
            <LinkButton to="/templates" size="lg" className="mt-8 h-14 px-8 text-base" icon={<Camera className="size-[18px]" aria-hidden />}>
              Start Photobooth
            </LinkButton>
          </PageContainer>
        </section>
      </main>
      <Footer />
    </div>
  );
}
