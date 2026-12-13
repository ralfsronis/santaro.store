"use client";

import type { Localized } from "@/lib/i18n/config";
import { inputCls } from "./ui";

/** LV + EN side by side (stacked on small screens). LV is the site's default language. */
export function LocalizedField({
  label,
  value,
  onChange,
  multiline,
  rows = 3,
  max,
  hint,
}: {
  label: string;
  value: Localized;
  onChange: (v: Localized) => void;
  multiline?: boolean;
  rows?: number;
  max?: number;
  hint?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 flex w-full items-baseline justify-between text-[13px] font-medium text-ink-2">
        <span>{label}</span>
        {hint && <span className="text-[12px] font-normal text-ink-3">{hint}</span>}
      </legend>
      <div className="grid gap-2 md:grid-cols-2">
        {(["lv", "en"] as const).map((l) => {
          const v = value[l] ?? "";
          const common = {
            value: v,
            "aria-label": `${label} (${l.toUpperCase()})`,
            maxLength: max,
            onChange: (e: { target: { value: string } }) => onChange({ ...value, [l]: e.target.value }),
            className: `${inputCls} pl-10`,
          };
          return (
            <div key={l} className="relative">
              <span className="pointer-events-none absolute left-3 top-2.5 text-[11px] font-semibold text-ink-3">{l.toUpperCase()}</span>
              {multiline ? <textarea rows={rows} {...common} /> : <input {...common} />}
              {max && <span className="pointer-events-none absolute bottom-1.5 right-2 text-[11px] tabular-nums text-ink-3">{max - v.length}</span>}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
