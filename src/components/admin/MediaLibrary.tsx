"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteMedia, replaceFile, saveAlt } from "@/app/admin/(panel)/media/actions";
import { ArtImage } from "@/components/ui/ArtImage";
import type { MediaImage } from "@/lib/media";
import { Uploader } from "./Uploader";
import { Button, inputCls, Notice } from "./ui";

type Item = MediaImage & { createdAt: string };

export function MediaLibrary({ items, unused }: { items: Item[]; unused: string[] }) {
  const router = useRouter();
  const [sel, setSel] = useState<Item | null>(null);
  const [filter, setFilter] = useState<"all" | "noalt" | "unused">("all");
  const shown = items.filter((m) => (filter === "noalt" ? !m.alt.lv || !m.alt.en : filter === "unused" ? unused.includes(m.id) : true));

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div>
        <Uploader onUploaded={() => router.refresh()} />
        <div className="mt-5 flex flex-wrap gap-2 text-[13px]" role="group" aria-label="Filter">
          {(
            [
              ["all", `All (${items.length})`],
              ["noalt", `Missing alt text (${items.filter((m) => !m.alt.lv || !m.alt.en).length})`],
              ["unused", `Unused (${unused.length})`],
            ] as const
          ).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className="rounded-full border border-soot/15 px-3 py-1.5 aria-pressed:bg-soot aria-pressed:text-paper">
              {label}
            </button>
          ))}
        </div>
        <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {shown.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setSel(m)}
                aria-pressed={sel?.id === m.id}
                className="relative block w-full overflow-hidden rounded-lg ring-offset-2 aria-pressed:ring-2 aria-pressed:ring-spray"
              >
                <ArtImage image={m} locale="en" sizes="160px" fill className="aspect-square" />
                {(!m.alt.lv || !m.alt.en) && <span className="absolute left-1 top-1 rounded bg-sun px-1.5 text-[11px] font-semibold">alt</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <aside className="xl:sticky xl:top-6 xl:self-start">
        {sel ? <Inspector key={sel.id} item={sel} unused={unused.includes(sel.id)} onDone={() => router.refresh()} onDeleted={() => (setSel(null), router.refresh())} /> : <Notice>Select an image to edit its alt text, replace or delete it.</Notice>}
      </aside>
    </div>
  );
}

function Inspector({ item, unused, onDone, onDeleted }: { item: Item; unused: boolean; onDone: () => void; onDeleted: () => void }) {
  const [alt, setAlt] = useState({ lv: item.alt.lv ?? "", en: item.alt.en ?? "" });
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-4 rounded-2xl border border-soot/10 bg-white p-5">
      <ArtImage image={item} locale="en" sizes="360px" className="rounded-lg" />
      <p className="text-[12px] text-ink-3">
        {item.width}×{item.height} · {item.bucket === "static" ? "bundled with the site" : "uploaded"} · {new Date(item.createdAt).toLocaleDateString("en-GB")}
      </p>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      {(["lv", "en"] as const).map((l) => (
        <div key={l}>
          <label className="mb-1.5 block text-[13px] font-medium text-ink-2">Alt text ({l.toUpperCase()})</label>
          <textarea rows={2} value={alt[l]} onChange={(e) => setAlt({ ...alt, [l]: e.target.value })} className={inputCls} placeholder="Describe what's in the picture" />
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await saveAlt(item.id, alt);
              setMsg(r.ok ? { tone: "ok", text: "Saved." } : { tone: "error", text: r.error ?? "Failed" });
              if (r.ok) onDone();
            })
          }
        >
          Save alt text
        </Button>
        {item.bucket === "media" && (
          <label className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-soot/15 px-4 text-[14px] font-medium hover:border-soot">
            Replace file
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const fd = new FormData();
                fd.set("file", f);
                start(async () => {
                  const r = await replaceFile(item.id, fd);
                  setMsg(r.ok ? { tone: "ok", text: "Replaced everywhere it's used." } : { tone: "error", text: r.error ?? "Failed" });
                  if (r.ok) onDone();
                });
              }}
            />
          </label>
        )}
        <Button
          tone="danger"
          disabled={pending || !unused}
          title={unused ? "Delete" : "In use — can't delete"}
          onClick={() => {
            if (!confirm("Delete this image permanently?")) return;
            start(async () => {
              const r = await deleteMedia(item.id);
              if (r.ok) onDeleted();
              else setMsg({ tone: "error", text: r.error ?? "Failed" });
            });
          }}
        >
          Delete
        </Button>
      </div>
      {!unused && <p className="text-[12px] text-ink-3">In use — remove it from artworks/posts before deleting.</p>}
    </div>
  );
}
