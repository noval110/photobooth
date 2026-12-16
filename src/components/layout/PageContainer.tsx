import type { ReactNode } from "react";

export function PageContainer({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

type SectionHeaderProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2";
  className?: string;
};

export function SectionHeader({ eyebrow, title, description, align = "left", as = "h2", className = "" }: SectionHeaderProps) {
  const Heading = as;
  const centered = align === "center";
  return (
    <header className={`${centered ? "mx-auto text-center" : ""} max-w-2xl ${className}`}>
      {eyebrow && (
        <p className="mb-3 font-display text-xs font-bold uppercase tracking-[0.16em] text-lavender">{eyebrow}</p>
      )}
      <Heading
        className={
          as === "h1"
            ? "text-[28px] leading-[1.1] font-extrabold sm:text-[34px] lg:text-[38px]"
            : "text-[24px] leading-[1.15] font-extrabold sm:text-[28px]"
        }
      >
        {title}
      </Heading>
      {description && <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{description}</p>}
    </header>
  );
}
