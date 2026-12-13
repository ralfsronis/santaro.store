"use client";

import { useEffect, useState, useTransition } from "react";
import { saveSettings } from "@/app/admin/(panel)/settings/actions";
import { blank, isLocalizedShape } from "@/lib/admin/shape";
import { LocalizedField } from "./fields";
import { Button, Card, inputCls, Label, Notice } from "./ui";

type Json = string | Json[] | { [k: string]: Json };
type Settings = Record<string, Json>;

const SECTIONS: { title: string; keys: string[]; note?: string }[] = [
  { title: "Identity & links", keys: ["artistName", "handle", "instagramUrl", "dmUrl", "email", "location", "role"] },
  { title: "About — hero", keys: ["aboutTitle", "heroTag", "heroSub", "surfacesLine"] },
  { title: "About — facts", keys: ["facts"] },
  { title: "About — questions & answers", keys: ["qna"] },
  { title: "Quote", keys: ["quote"] },
  { title: "Cherry character", keys: ["cherry"] },
  { title: "Process", keys: ["process", "processTag"] },
  { title: "Car design session", keys: ["carSession"] },
  { title: "Masterclass", keys: ["masterclass"] },
  { title: "Footer & shipping", keys: ["footerTag", "shipping"] },
  { title: "Search & sharing (SEO)", keys: ["seo"], note: "Default title and description for search engines and link previews." },
];

const LABELS: Record<string, string> = {
  artistName: "Artist name",
  instagramUrl: "Instagram URL",
  dmUrl: "Instagram DM link",
  email: "Public e-mail (leave empty to hide)",
  aboutTitle: "Headline",
  heroTag: "Statement",
  heroSub: "Sub-line",
  surfacesLine: "Surfaces line",
  qna: "Q&A",
  q: "Question",
  a: "Answer",
  processTag: "Closing line",
  priceSub: "Price note",
  footerTag: "Footer line",
};
const human = (k: string) => LABELS[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
const LONG = new Set(["a", "text", "heroTag", "description", "note", "sub"]);

function Node({ name, value, template, onChange }: { name: string; value: Json; template: Json; onChange: (v: Json) => void }) {
  if (typeof template === "string") {
    return (
      <div>
        <Label>{human(name)}</Label>
        <input className={inputCls} value={value as string} onChange={(e) => onChange(e.target.value)} aria-label={human(name)} />
      </div>
    );
  }
  if (isLocalizedShape(template)) {
    const v = value as { lv: string; en: string };
    return <LocalizedField label={human(name)} value={v} onChange={(n) => onChange({ lv: n.lv ?? "", en: n.en ?? "" })} multiline={LONG.has(name)} rows={name === "a" ? 5 : 3} />;
  }
  if (Array.isArray(template)) {
    const list = value as Json[];
    const move = (i: number, d: number) => {
      const next = [...list];
      const [x] = next.splice(i, 1);
      next.splice(i + d, 0, x);
      onChange(next);
    };
    return (
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-[13px] font-medium text-ink-2">{human(name)}</legend>
        {list.map((item, i) => (
          <div key={i} className="rounded-xl border border-soot/10 bg-paper/60 p-3">
            <div className="mb-2 flex items-center justify-between text-[12px] text-ink-3">
              <span>#{i + 1}</span>
              <span className="flex gap-1">
                <button type="button" className="rounded px-2 py-1 hover:bg-paper-2 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${human(name)} ${i + 1} up`}>
                  ↑
                </button>
                <button type="button" className="rounded px-2 py-1 hover:bg-paper-2 disabled:opacity-30" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${human(name)} ${i + 1} down`}>
                  ↓
                </button>
                <button type="button" className="rounded px-2 py-1 text-spray-ink hover:bg-spray/10" onClick={() => onChange(list.filter((_, j) => j !== i))} aria-label={`Remove ${human(name)} ${i + 1}`}>
                  Remove
                </button>
              </span>
            </div>
            <Node name={name} value={item} template={template[0]} onChange={(n) => onChange(list.map((x, j) => (j === i ? n : x)))} />
          </div>
        ))}
        <button type="button" onClick={() => onChange([...list, blank(template[0]) as Json])} className="justify-self-start rounded-lg border border-dashed border-soot/25 px-3 py-2 text-[13px] hover:border-soot">
          + Add {list.length ? "another" : "item"}
        </button>
      </fieldset>
    );
  }
  const obj = value as Record<string, Json>;
  const t = template as Record<string, Json>;
  return (
    <div className="grid gap-4">
      {Object.keys(t).map((k) => (
        <Node key={k} name={k} value={obj[k]} template={t[k]} onChange={(n) => onChange({ ...obj, [k]: n })} />
      ))}
    </div>
  );
}

export function SettingsEditor({ initial, template }: { initial: Settings; template: Settings }) {
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);

  const save = () =>
    start(async () => {
      const r = await saveSettings(values);
      if (r.ok) {
        setSaved(values);
        setStatus({ tone: "ok", text: `Saved ${new Date(r.at).toLocaleTimeString()} · live on the site` });
      } else setStatus({ tone: "error", text: r.error });
    });

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        if (dirty) save();
      }
    };
    addEventListener("beforeunload", warn);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("beforeunload", warn);
      removeEventListener("keydown", key);
    };
  });

  return (
    <div className="grid gap-6">
      {SECTIONS.map((s) => (
        <Card key={s.title} title={s.title}>
          {s.note && <p className="-mt-2 mb-4 text-[13px] text-ink-3">{s.note}</p>}
          <div className="grid gap-4">
            {s.keys.map((k) => (
              <Node key={k} name={k} value={values[k]} template={template[k]} onChange={(n) => setValues((v) => ({ ...v, [k]: n }))} />
            ))}
          </div>
        </Card>
      ))}
      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 border-t border-soot/10 bg-paper/95 px-1 py-3 backdrop-blur">
        <Button type="button" onClick={save} disabled={!dirty || pending}>
          {pending ? "Saving…" : "Save site content"}
        </Button>
        {dirty && !pending && <span className="text-[13px] text-ink-3">Unsaved changes · ⌘S</span>}
        {status && !dirty && <Notice tone={status.tone}>{status.text}</Notice>}
        {status?.tone === "error" && dirty && <Notice tone="error">{status.text}</Notice>}
      </div>
    </div>
  );
}
