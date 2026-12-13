"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { reorderArtworks } from "@/app/admin/(panel)/artworks/actions";
import { ArtImage } from "@/components/ui/ArtImage";
import type { MediaImage } from "@/lib/media";
import { Sortable } from "./Sortable";
import { Badge, Notice } from "./ui";

export type ArtworkRow = {
  id: string;
  slug: string;
  title: string;
  status: "draft" | "published";
  availability: string | null;
  featured: boolean;
  category: string | null;
  year: number | null;
  thumb: MediaImage | null;
};

export function ArtworkList({ rows, canReorder }: { rows: ArtworkRow[]; canReorder: boolean }) {
  const [items, setItems] = useState(rows);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const change = (next: ArtworkRow[]) => {
    setItems(next);
    start(async () => {
      const r = await reorderArtworks(next.map((i) => i.id));
      setMsg(r.ok ? "Order saved — the gallery uses this order." : r.error ?? "Failed");
    });
  };
  if (!items.length) return <Notice>No artworks here yet.</Notice>;
  return (
    <>
      <p className="mb-3 h-5 text-[13px] text-ink-3" aria-live="polite">
        {pending ? "Saving order…" : msg ?? (canReorder ? "Drag the handle (or focus it and use space + arrows) to change the gallery order." : "Clear the filter to reorder.")}
      </p>
      <Sortable
        items={items}
        onChange={canReorder ? change : () => undefined}
        className="divide-y divide-soot/10 rounded-2xl border border-soot/10 bg-white"
        render={(a, handle) => (
          <div className="flex items-center gap-3 px-3 py-2">
            {canReorder ? handle : <span className="w-7" />}
            <span className="block h-12 w-12 shrink-0 overflow-hidden rounded-md bg-paper-2">{a.thumb && <ArtImage image={a.thumb} locale="en" sizes="48px" fill className="h-12 w-12" />}</span>
            <Link href={`/admin/artworks/${a.id}`} className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium hover:text-spray-ink">{a.title}</span>
              <span className="block truncate text-[12px] text-ink-3">
                /{a.slug} {a.category ? `· ${a.category}` : ""} {a.year ? `· ${a.year}` : ""}
              </span>
            </Link>
            <span className="hidden items-center gap-1.5 sm:flex">
              {a.featured && <Badge tone="blue">featured</Badge>}
              {a.availability && <Badge tone={a.availability === "available" ? "green" : a.availability === "sold" ? "neutral" : "sun"}>{a.availability}</Badge>}
              <Badge tone={a.status === "published" ? "green" : "sun"}>{a.status}</Badge>
            </span>
          </div>
        )}
      />
    </>
  );
}
