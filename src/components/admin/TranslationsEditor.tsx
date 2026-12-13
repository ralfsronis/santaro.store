"use client";

import { useMemo, useState, useTransition } from "react";
import { saveTranslations } from "@/app/admin/(panel)/translations/actions";
import { Button, inputCls, Notice } from "./ui";

type Row = { key: string; lv: string; en: string; defLv: string; defEn: string };
type Edit = Record<string, string>; // `${key}|${locale}` → value

export function TranslationsEditor({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [edits, setEdits] = useState<Edit>({});
  const [base, setBase] = useState(() => Object.fromEntries(rows.flatMap((r) => [[`${r.key}|lv`, r.lv], [`${r.key}|en`, r.en]])) as Edit);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = rows.filter((r) => {
      const lv = edits[`${r.key}|lv`] ?? base[`${r.key}|lv`];
      const en = edits[`${r.key}|en`] ?? base[`${r.key}|en`];
      if (onlyChanged && lv === r.defLv && en === r.defEn) return false;
      return !needle || [r.key, lv, en].some((s) => s.toLowerCase().includes(needle));
    });
    const g = new Map<string, Row[]>();
    for (const r of list) {
      const k = r.key.split(".")[0];
      g.set(k, [...(g.get(k) ?? []), r]);
    }
    return [...g];
  }, [rows, q, onlyChanged, edits, base]);

  const dirty = Object.entries(edits).filter(([k, v]) => v !== base[k]);
  const save = () =>
    start(async () => {
      const res = await saveTranslations(dirty.map(([k, value]) => ({ key: k.split("|")[0], locale: k.split("|")[1], value })));
      if (res.ok) {
        const next = { ...base };
        for (const [k, v] of dirty) {
          const [key, l] = k.split("|");
          const r = rows.find((x) => x.key === key)!;
          next[k] = v.trim() || (l === "lv" ? r.defLv : r.defEn);
        }
        setBase(next);
        setEdits({});
        setStatus({ tone: "ok", text: `Saved ${dirty.length} string${dirty.length === 1 ? "" : "s"} · live on the site` });
      } else setStatus({ tone: "error", text: res.error });
    });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" placeholder="Search keys or text…" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} max-w-sm`} aria-label="Search translations" />
        <label className="inline-flex items-center gap-2 text-[14px]">
          <input type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} /> Only customised
        </label>
      </div>
      {groups.map(([group, list]) => (
        <section key={group} className="rounded-2xl border border-soot/10 bg-white">
          <h2 className="border-b border-soot/10 px-4 py-2.5 text-[13px] font-semibold uppercase tracking-wide text-ink-3">{group}</h2>
          <ul className="divide-y divide-soot/5">
            {list.map((r) => (
              <li key={r.key} className="grid gap-2 px-4 py-3 lg:grid-cols-[200px_1fr_1fr] lg:items-start">
                <code className="pt-2.5 text-[12px] text-ink-3">{r.key.slice(group.length + 1)}</code>
                {(["lv", "en"] as const).map((l) => {
                  const id = `${r.key}|${l}`;
                  const v = edits[id] ?? base[id];
                  const def = l === "lv" ? r.defLv : r.defEn;
                  const custom = v !== def;
                  const long = def.length > 70;
                  const props = {
                    value: v,
                    "aria-label": `${r.key} (${l.toUpperCase()})`,
                    onChange: (e: { target: { value: string } }) => setEdits((x) => ({ ...x, [id]: e.target.value })),
                    className: `${inputCls} pl-10 ${custom ? "border-sun bg-sun/5" : ""}`,
                  };
                  return (
                    <div key={l} className="relative">
                      <span className="pointer-events-none absolute left-3 top-2.5 text-[11px] font-semibold text-ink-3">{l.toUpperCase()}</span>
                      {long ? <textarea rows={3} {...props} /> : <input {...props} />}
                      {custom && (
                        <button type="button" onClick={() => setEdits((x) => ({ ...x, [id]: def }))} className="mt-1 text-[12px] text-ink-3 underline underline-offset-2 hover:text-soot" title={def}>
                          Reset to built-in
                        </button>
                      )}
                    </div>
                  );
                })}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!groups.length && <Notice>No strings match.</Notice>}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-soot/10 bg-paper/95 py-3 backdrop-blur">
        <Button type="button" onClick={save} disabled={!dirty.length || pending}>
          {pending ? "Saving…" : dirty.length ? `Save ${dirty.length} change${dirty.length === 1 ? "" : "s"}` : "Save"}
        </Button>
        {status && <Notice tone={status.tone}>{status.text}</Notice>}
      </div>
    </div>
  );
}
