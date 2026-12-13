"use client";

import { useEffect, useRef, useState } from "react";
import { ArtImage } from "@/components/ui/ArtImage";
import type { MediaImage } from "@/lib/media";
import { Uploader } from "./Uploader";
import { Button } from "./ui";

/** Modal: pick existing images or upload new ones (new uploads are selected automatically). */
export function MediaPicker({
  media,
  onPick,
  multiple = true,
  label = "Add images",
  onUploaded,
}: {
  media: MediaImage[];
  onPick: (ids: string[]) => void;
  multiple?: boolean;
  label?: string;
  onUploaded?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const close = () => setPicked([]);
    d.addEventListener("close", close);
    return () => d.removeEventListener("close", close);
  }, []);
  const shown = q ? media.filter((m) => `${m.alt.lv ?? ""} ${m.alt.en ?? ""} ${m.path}`.toLowerCase().includes(q.toLowerCase())) : media;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : multiple ? [...p, id] : [id]));

  return (
    <>
      <Button type="button" tone="ghost" onClick={() => dialog.current?.showModal()}>
        {label}
      </Button>
      <dialog ref={dialog} className="m-auto w-[min(960px,94vw)] rounded-2xl bg-paper p-0 backdrop:bg-soot/60">
        <div className="flex max-h-[86vh] flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-soot/10 p-4">
            <h2 className="text-[16px] font-semibold">{label}</h2>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search alt text…" className="h-9 w-56 rounded-lg border border-soot/15 bg-white px-3 text-[14px]" />
          </header>
          <div className="overflow-y-auto p-4">
            <Uploader
              compact
              onUploaded={(ids) => {
                onUploaded?.();
                if (ids.length) {
                  onPick(multiple ? ids : ids.slice(0, 1));
                  dialog.current?.close();
                }
              }}
            />
            <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
              {shown.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => toggle(m.id)} aria-pressed={picked.includes(m.id)} className="relative block w-full overflow-hidden rounded-lg ring-offset-2 aria-pressed:ring-2 aria-pressed:ring-spray">
                    <ArtImage image={m} locale="en" sizes="150px" fill className="aspect-square" />
                    {picked.includes(m.id) && <span className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-spray text-[12px] font-bold">{picked.indexOf(m.id) + 1}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <footer className="flex justify-end gap-2 border-t border-soot/10 p-4">
            <Button type="button" tone="ghost" onClick={() => dialog.current?.close()}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!picked.length}
              onClick={() => {
                onPick(picked);
                dialog.current?.close();
              }}
            >
              Use {picked.length || ""} selected
            </Button>
          </footer>
        </div>
      </dialog>
    </>
  );
}
