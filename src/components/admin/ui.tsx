import type { ComponentProps, ReactNode } from "react";

/** Small, consistent admin kit: calm, legible, keyboard-first. The art lives on the public site. */
export const inputCls =
  "w-full rounded-lg border border-soot/15 bg-white px-3 py-2.5 text-[15px] text-soot outline-none transition-[border-color,box-shadow] placeholder:text-ink-3 focus:border-soot focus:shadow-[0_0_0_3px_rgb(255_52_23/0.18)] disabled:opacity-60";

export function Label({ children, hint, htmlFor }: { children: ReactNode; hint?: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px] font-medium text-ink-2">
      <span>{children}</span>
      {hint && <span className="text-[12px] font-normal text-ink-3">{hint}</span>}
    </label>
  );
}

/** Wraps a single control so the label names it (implicit association). */
export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px] font-medium text-ink-2">
        <span>{label}</span>
        {hint && <span className="text-[12px] font-normal text-ink-3">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

type BtnProps = ComponentProps<"button"> & { tone?: "primary" | "ghost" | "danger" };
export function Button({ tone = "primary", className = "", ...rest }: BtnProps) {
  const tones = {
    primary: "bg-soot text-paper hover:bg-soot-3",
    ghost: "border border-soot/15 bg-white text-soot hover:border-soot",
    danger: "border border-spray-ink/30 bg-white text-spray-ink hover:bg-spray-ink hover:text-white",
  };
  return (
    <button
      {...rest}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-[14px] font-medium transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${tones[tone]} ${className}`}
    />
  );
}

export function Card({ children, className = "", title, actions }: { children: ReactNode; className?: string; title?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-2xl border border-soot/10 bg-white p-5 sm:p-6 ${className}`}>
      {(title || actions) && (
        <header className="mb-4 flex items-center justify-between gap-4">
          {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 text-[14px] text-ink-3">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "sun" | "red" | "blue" }) {
  const tones = {
    neutral: "bg-paper-2 text-ink-2",
    green: "bg-green/20 text-[#146b33]",
    sun: "bg-sun/30 text-[#6b5000]",
    red: "bg-spray/15 text-spray-ink",
    blue: "bg-ocean/10 text-ocean",
  };
  return <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${tones[tone]}`}>{children}</span>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "ok"; children: ReactNode }) {
  const tones = { info: "bg-paper-2 text-ink-2", error: "bg-spray/10 text-spray-ink", ok: "bg-green/15 text-[#146b33]" };
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-[14px] ${tones[tone]}`}>
      {children}
    </p>
  );
}
