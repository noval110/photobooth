import { Link } from "react-router-dom";
import { PageContainer } from "./PageContainer";

const LINKS = [
  { label: "Themes", to: "/templates" },
  { label: "How it works", to: "/#how-it-works" },
  { label: "Privacy", to: "/#about" },
];

export function Footer() {
  return (
    <footer className="overflow-hidden border-t border-line">
      <PageContainer className="flex flex-col gap-6 pt-10 sm:flex-row sm:items-end sm:justify-between">
        <p className="max-w-xs text-sm leading-relaxed text-ink-soft">
          A tiny photobooth that lives in your browser. Photos are made on your device and stay there.
        </p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            {LINKS.map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="text-ink-soft transition-colors hover:text-ink">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </PageContainer>
      {/* Oversized wordmark, cropped by the page edge like a printed stamp. */}
      <p
        aria-hidden
        className="mt-6 -mb-[0.2em] text-center font-display text-[clamp(3.2rem,13.6vw,12.2rem)] leading-[0.8] font-extrabold tracking-[-0.06em] text-plum select-none"
      >
        Angelica<span className="text-blush">Studio</span>
      </p>
      {/* Full-width strip that crops the bottom of the wordmark. */}
      <div className="relative border-t border-line bg-canvas">
        <PageContainer className="flex flex-col gap-1 py-5 text-[13px] text-ink-soft sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} AngelicaStudio. Capture your moments, create your memories.</p>
          <p>No sign-up. No uploads.</p>
        </PageContainer>
      </div>
    </footer>
  );
}
