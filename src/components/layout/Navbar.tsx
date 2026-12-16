import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Camera, Menu, X } from "lucide-react";
import { LinkButton } from "../common/Button";
import { Logo } from "./Logo";

const NAV_ITEMS = [
  { label: "Themes", to: "/#themes" },
  { label: "How it works", to: "/#how-it-works" },
  { label: "About", to: "/#about" },
];

/** Floating pill navigation for the marketing page. */
export function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname, location.hash]);

  return (
    <header className="sticky top-3 z-40 px-3 sm:top-4 sm:px-6">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between rounded-full border border-line bg-surface/90 pr-2 pl-4 shadow-[0_10px_30px_-18px_rgb(36_35_42/0.35)] backdrop-blur-md sm:pl-5">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-0.5 md:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              aria-current={location.hash === item.to.slice(1) ? "true" : undefined}
              className="rounded-full px-4 py-2 text-sm font-medium text-ink-soft transition-colors duration-150 hover:bg-mist hover:text-ink aria-[current]:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <span className="hidden sm:block">
            <LinkButton to="/templates" size="sm" icon={<Camera className="size-4" aria-hidden />}>
              Start Photobooth
            </LinkButton>
          </span>
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-full text-ink hover:bg-mist md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="animate-rise-in mx-auto mt-2 flex max-w-[1120px] flex-col gap-1 rounded-[24px] border border-line bg-surface p-3 shadow-lift md:hidden"
        >
          {NAV_ITEMS.map((item) => (
            <Link key={item.label} to={item.to} className="rounded-xl px-3 py-3 text-[15px] font-medium text-ink hover:bg-mist">
              {item.label}
            </Link>
          ))}
          <LinkButton to="/templates" className="mt-1" icon={<Camera className="size-4" aria-hidden />}>
            Start Photobooth
          </LinkButton>
        </nav>
      )}
    </header>
  );
}
