import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { LoaderCircle } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "dark";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold whitespace-nowrap select-none " +
  "transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out " +
  "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45";

const variants: Record<Variant, string> = {
  // Plum (not lavender) carries white text at WCAG AA contrast.
  primary: "bg-plum text-white shadow-[0_8px_20px_-10px_rgb(89_74_131/0.7)] hover:bg-plum-deep",
  secondary: "bg-surface text-ink border border-line hover:border-lavender/50 hover:bg-mist/60",
  ghost: "text-ink-soft hover:text-ink hover:bg-mist",
  dark: "bg-ink text-white hover:bg-black",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[13px]",
  md: "h-11 px-5 text-sm",
  lg: "h-13 px-7 text-[15px]",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconRight?: ReactNode;
  loading?: boolean;
  className?: string;
  children?: ReactNode;
};

export type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement>;

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", icon, iconRight, loading, className, children, disabled, type, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
      {iconRight}
    </button>
  );
});

type LinkButtonProps = CommonProps & { to: string; onClick?: () => void; "aria-label"?: string };

export function LinkButton({ to, variant = "primary", size = "md", icon, iconRight, className, children, ...rest }: LinkButtonProps) {
  return (
    // Same-document View Transition between routes (not for in-page #anchors).
    <Link to={to} viewTransition={!to.startsWith("/#")} className={buttonClasses(variant, size, className)} {...rest}>
      {icon}
      {children}
      {iconRight}
    </Link>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  tone?: "light" | "dark";
  size?: "sm" | "md";
};

export function IconButton({ label, tone = "light", size = "md", className = "", children, ...rest }: IconButtonProps) {
  const toneClass =
    tone === "dark"
      ? "bg-ink/70 text-white hover:bg-ink backdrop-blur-sm"
      : "bg-surface text-ink border border-line hover:bg-mist";
  const sizeClass = size === "sm" ? "size-8" : "size-10";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40 ${toneClass} ${sizeClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
