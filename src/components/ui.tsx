"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; children: ReactNode }) {
  const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-5 py-2.5 text-base", lg: "px-8 py-4 text-xl" }[size];
  const variants: Record<Variant, string> = {
    primary:
      "bg-cranberry text-cream font-display font-bold shadow-[0_0_0_2px_#E5C583,0_6px_16px_rgba(0,0,0,.35)] hover:bg-[#c9463f] active:translate-y-px",
    secondary: "border-2 border-gold text-gold font-bold hover:bg-gold/10",
    ghost: "text-cream/80 hover:text-cream hover:bg-cream/10 font-semibold",
    danger: "border-2 border-cranberry text-[#ff9a91] font-bold hover:bg-cranberry/20",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full transition disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold ${sizes} ${variants[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Panel({ title, children, actions }: { title?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gold/30 bg-forest/70 p-4">
      {(title || actions) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-lg font-bold text-gold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export const inputClass =
  "rounded-xl border-2 border-gold/50 bg-forest-dark px-4 py-2.5 text-cream placeholder:text-cream/40 focus:border-gold focus:outline-none";
