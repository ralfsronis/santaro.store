"use client";

import { useState, useTransition } from "react";
import { saveTaxonomy } from "@/app/admin/(panel)/taxonomy/actions";
import type { Localized } from "@/lib/i18n/config";
import { slugify } from "@/lib/admin/l10n";
import { LocalizedField } from "./fields";
import { Button, Card, inputCls, Label, Notice } from "./ui";

export type TaxRow = {
  id?: string;
  key: string;
  slug: string;
  name: Localized;
  description?: Localized;
  status?: "draft" | "published";
  uses: number;
};

export function TaxonomyEditor({ kind, initial }: { kind: "categories" | "collections"; initial: TaxRow[] }) {
  const [rows, setRows] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(rows) !== saved;
  const isCol = kind === "collections";
  const set = (i: number, p: Partial<TaxRow>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const move = (i: number, d: number) =>
    setRows((r) => {
      const n = [...r];
      const [x] = n.splice(i, 1);
      n.splice(i + d, 0, x);
      return n;
    });
  const remove = (i: number) => {
    const r = rows[i];
    if (r.uses && !confirm(`"${r.name.en || r.name.lv}" is used by ${r.uses} artwork(s). They will keep everything else but lose this ${isCol ? "collection" : "category"}. Remove?`)) return;
    setRows((x) => x.filter((_, j) => j !== i));
  };
  const save = () =>
    start(async () => {
      const res = await saveTaxonomy(
        kind,
        rows.map(({ key: _k, uses: _u, ...r }) => r),
      );
      if (res.ok) {
        setSaved(JSON.stringify(rows));
        setStatus({ tone: "ok", text: "Saved · live on the site" });
      } else setStatus({ tone: "error", text: res.error });
    });

  return (
    <Card title={isCol ? "Collections" : "Categories (surfaces)"} actions={<span className="text-[12px] text-ink-3">{isCol ? "Series that group works" : "Used as gallery filters"}</span>}>
      <ol className="grid gap-3">
        {rows.map((r, i) => (
          <li key={r.key} className="rounded-xl border border-soot/10 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <span className="font-semibold">
                {r.name.en || r.name.lv || "New"} <span className="font-normal text-ink-3">· {r.uses} works</span>
              </span>
              <span className="flex items-center gap-1">
                {isCol && (
                  <label className="mr-2 inline-flex items-center gap-1.5">
                    <input type="checkbox" checked={r.status !== "draft"} onChange={(e) => set(i, { status: e.target.checked ? "published" : "draft" })} /> Visible
                  </label>
                )}
                <button type="button" className="rounded px-2 py-1 hover:bg-paper-2 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${r.slug} up`}>
                  ↑
                </button>
                <button type="button" className="rounded px-2 py-1 hover:bg-paper-2 disabled:opacity-30" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${r.slug} down`}>
                  ↓
                </button>
                <button type="button" className="rounded px-2 py-1 text-spray-ink hover:bg-spray/10" onClick={() => remove(i)}>
                  Remove
                </button>
              </span>
            </div>
            <div className="grid gap-3">
              <LocalizedField label="Name" value={r.name} max={80} onChange={(name) => set(i, { name, slug: r.id ? r.slug : slugify(name.en || name.lv || "") })} />
              {isCol && <LocalizedField label="Description" value={r.description ?? {}} max={600} multiline onChange={(description) => set(i, { description })} />}
              <div className="max-w-xs">
                <Label htmlFor={`${kind}-${r.key}`} hint="used in gallery URLs">
                  Slug
                </Label>
                <input id={`${kind}-${r.key}`} className={inputCls} value={r.slug} onChange={(e) => set(i, { slug: e.target.value })} />
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          tone="ghost"
          onClick={() => setRows((r) => [...r, { key: crypto.randomUUID(), slug: "", name: { lv: "", en: "" }, description: { lv: "", en: "" }, status: "published", uses: 0 }])}
        >
          + Add {isCol ? "collection" : "category"}
        </Button>
        <Button type="button" onClick={save} disabled={!dirty || pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {status && <Notice tone={status.tone}>{status.text}</Notice>}
      </div>
    </Card>
  );
}
