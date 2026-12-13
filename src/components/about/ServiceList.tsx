"use client";

import type { Localized, Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/config";
import { play } from "@/lib/sound";

const TO_TYPE: Record<string, string> = { murals: "mural", interior: "interior", live: "live", canvas: "canvas", apparel: "apparel" };

/** Services as big rows: a spray fill wipes in from the left on hover/focus; picking one preselects it in the form. */
export function ServiceList({ services, locale }: { services: { slug: string; title: Localized; detail: Localized }[]; locale: Locale }) {
  return (
    <ul className="border-t border-soot/15">
      {services.map((s, i) => (
        <li key={s.slug} className="border-b border-soot/15">
          <a
            href="#commission"
            onPointerEnter={() => play("hover")}
            onClick={() => {
              const type = TO_TYPE[s.slug];
              if (type) window.dispatchEvent(new CustomEvent("kr:project-type", { detail: type }));
            }}
            className="group relative grid grid-cols-[3ch_1fr_auto] items-baseline gap-x-4 gap-y-1 overflow-hidden px-1 py-6 outline-none sm:grid-cols-[4ch_1fr_1fr_auto] sm:py-8"
          >
            <span
              aria-hidden
              className="absolute inset-0 -z-0 origin-left scale-x-0 bg-spray transition-transform duration-[520ms] ease-[var(--ease-in-out)] group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
            />
            <span className="meta relative tabular-nums text-ink-3 group-hover:text-soot">{String(i + 1).padStart(2, "0")}</span>
            <span className="display relative text-[clamp(28px,4.2vw,60px)] leading-[1.02] transition-transform duration-[520ms] ease-[var(--ease-out)] group-hover:translate-x-2">
              {t(s.title, locale)}
            </span>
            <span className="relative col-start-2 text-[16px] text-ink-2 group-hover:text-soot sm:col-start-3 sm:row-start-1 sm:text-[18px]">{t(s.detail, locale)}</span>
            <span
              aria-hidden
              className="relative col-start-3 row-start-1 text-[28px] transition-transform duration-[520ms] ease-[var(--ease-out)] group-hover:-rotate-45 sm:col-start-4"
            >
              →
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
