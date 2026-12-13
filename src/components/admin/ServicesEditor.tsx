"use client";

import { useState, useTransition } from "react";
import { saveServices } from "@/app/admin/(panel)/settings/actions";
import type { Localized } from "@/lib/i18n/config";
import { slugify } from "@/lib/admin/l10n";
import { LocalizedField } from "./fields";
import { Button, Card, inputCls, Label, Notice } from "./ui";

export type ServiceRow = { id?: string; key: string; slug: string; title: Localized; detail: Localized; status: "draft" | "published" };

export function ServicesEditor({ initial }: { initial: ServiceRow[] }) {
  const [rows, setRows] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(rows) !== saved;
  const set = (i: number, patch: Partial<ServiceRow>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: number) =>
    setRows((r) => {
      const n = [...r];
      const [x] = n.splice(i, 1);
      n.splice(i + d, 0, x);
      return n;
    });

  const save = () =>
    start(async () => {
      const res = await saveServices(rows.map(({ key: _k, ...r }) => r));
      if (res.ok) {
        setSaved(JSON.stringify(rows));
        setStatus({ tone: "ok", text: "Services saved · reload to see new ids" });
      } else setStatus({ tone: "error", text: res.error });
    });

  return (
    <Card title="Services" actions={<span className="text-[12px] text-ink-3">Shown on the About page, in this order</span>}>
      <ol className="grid gap-3">
        {rows.map((s, i) => (
          <li key={s.key} className="rounded-xl border border-soot/10 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold">
                {i + 1}. {s.title.en || s.title.lv || "New service"}
              </span>
              <span className="flex items-center gap-1 text-[13px]">
                <label className="mr-2 inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={s.status === "published"} onChange={(e) => set(i, { status: e.target.checked ? "published" : "draft" })} /> Visible
                </label>
                <button type="button" className="rounded px-2 py-1 hover:bg-paper-2 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${s.slug} up`}>
                  ↑
                </button>
                <button type="button" className="rounded px-2 py-1 hover:bg-paper-2 disabled:opacity-30" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${s.slug} down`}>
                  ↓
                </button>
                <button type="button" className="rounded px-2 py-1 text-spray-ink hover:bg-spray/10" onClick={() => setRows((r) => r.filter((_, j) => j !== i))}>
                  Remove
                </button>
              </span>
            </div>
            <div className="grid gap-3">
              <LocalizedField label="Title" value={s.title} max={120} onChange={(title) => set(i, { title, slug: s.id ? s.slug : slugify(title.en || title.lv || "") })} />
              <LocalizedField label="Detail" value={s.detail} max={200} onChange={(detail) => set(i, { detail })} />
              <div className="max-w-xs">
                <Label htmlFor={`svc-${s.key}`}>Slug</Label>
                <input id={`svc-${s.key}`} className={inputCls} value={s.slug} onChange={(e) => set(i, { slug: e.target.value })} />
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          tone="ghost"
          onClick={() => setRows((r) => [...r, { key: crypto.randomUUID(), slug: "", title: { lv: "", en: "" }, detail: { lv: "", en: "" }, status: "published" }])}
        >
          + Add service
        </Button>
        <Button type="button" onClick={save} disabled={!dirty || pending}>
          {pending ? "Saving…" : "Save services"}
        </Button>
        {status && <Notice tone={status.tone}>{status.text}</Notice>}
      </div>
    </Card>
  );
}
