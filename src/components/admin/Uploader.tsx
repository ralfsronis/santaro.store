"use client";

import { useRef, useState, type DragEvent } from "react";
import { uploadMedia } from "@/app/admin/(panel)/media/actions";

/** Drop zone / file picker. Uploads one file at a time so each gets its own progress line. */
export function Uploader({ onUploaded, compact }: { onUploaded: (ids: string[]) => void; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [queue, setQueue] = useState<{ name: string; state: "waiting" | "uploading" | "done" | "error"; error?: string }[]>([]);

  const run = async (files: File[]) => {
    const list = files.filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setQueue(list.map((f) => ({ name: f.name, state: "waiting" })));
    const ids: string[] = [];
    for (let i = 0; i < list.length; i++) {
      setQueue((q) => q.map((x, j) => (j === i ? { ...x, state: "uploading" } : x)));
      const fd = new FormData();
      fd.set("file", list[i]);
      const r = await uploadMedia(fd);
      if (r.ok && r.id) ids.push(r.id);
      setQueue((q) => q.map((x, j) => (j === i ? { ...x, state: r.ok ? "done" : "error", error: r.error } : x)));
    }
    onUploaded(ids);
    if (input.current) input.current.value = "";
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    run([...e.dataTransfer.files]);
  };

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition-colors ${compact ? "p-4" : "p-8"} ${over ? "border-spray bg-spray/5" : "border-soot/15 bg-white hover:border-soot/40"}`}
      >
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" onChange={(e) => run([...(e.target.files ?? [])])} />
        <span className="text-[14px] font-medium">Drop images here or click to choose</span>
        <span className="mt-1 text-[12px] text-ink-3">JPEG, PNG, WebP, AVIF · up to 25 MB · originals are kept privately</span>
      </label>
      {queue.length > 0 && (
        <ul className="mt-3 grid gap-1 text-[13px]" aria-live="polite">
          {queue.map((q, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span className="truncate">{q.name}</span>
              <span className={q.state === "error" ? "text-spray-ink" : q.state === "done" ? "text-[#146b33]" : "text-ink-3"}>
                {q.state === "uploading" ? "processing…" : q.state === "error" ? q.error : q.state}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
