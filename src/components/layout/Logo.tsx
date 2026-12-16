import { Link } from "react-router-dom";

/** Brand mark: a tiny three-frame photo strip. */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#594A83" />
      <rect x="10.5" y="5.5" width="11" height="21" rx="1.6" fill="#FAF8F5" />
      <rect x="12.3" y="7.6" width="7.4" height="4.6" rx="0.8" fill="#F3B8C6" />
      <rect x="12.3" y="13.7" width="7.4" height="4.6" rx="0.8" fill="#8875C7" />
      <rect x="12.3" y="19.8" width="7.4" height="4.6" rx="0.8" fill="#F3B8C6" />
    </svg>
  );
}

export function Logo({ to = "/" }: { to?: string }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5 rounded-lg" aria-label="AngelicaStudio home">
      <LogoMark className="size-8 transition-transform duration-200 group-hover:-rotate-6" />
      <span className="font-display text-[17px] font-extrabold tracking-[-0.03em] text-ink">
        Angelica<span className="text-plum">Studio</span>
      </span>
    </Link>
  );
}
