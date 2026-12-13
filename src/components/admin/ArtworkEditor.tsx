"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { deleteArtwork, saveArtwork } from "@/app/admin/(panel)/artworks/actions";
import { ArtImage } from "@/components/ui/ArtImage";
import { slugify } from "@/lib/admin/l10n";
import type { ArtworkInput } from "@/lib/admin/schemas";
import type { Localized } from "@/lib/i18n/config";
import type { MediaImage } from "@/lib/media";
import { LocalizedField } from "./fields";
import { MediaPicker } from "./MediaPicker";
import { Sortable } from "./Sortable";
import { Button, Card, Field, inputCls, Notice } from "./ui";

type Option = { id: string; name: Localized };

export function ArtworkEditor({
  id,
  initial,
  media,
  categories,
  collections,
  publicHref,
}: {
  id: string;
  initial: ArtworkInput;
  media: MediaImage[];
  categories: Option[];
  collections: Option[];
  publicHref: string;
}) {
  const [a, setA] = useState<ArtworkInput>(initial);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [slugTouched, setSlugTouched] = useState(initial.status === "published");
  const [pending, start] = useTransition();
  const byId = useMemo(() => new Map(media.map((m) => [m.id, m])), [media]);

  const set = <K extends keyof ArtworkInput>(k: K, v: ArtworkInput[K]) => {
    setA((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  };

  // warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const save = (status?: "draft" | "published") =>
    start(async () => {
      const next = status ? { ...a, status } : a;
      const r = await saveArtwork(id, next);
      if (r.ok) {
        setA(next);
        setDirty(false);
        setMsg({ tone: "ok", text: `Saved ${new Date(r.savedAt!).toLocaleTimeString("en-GB")}${next.status === "published" ? " · live on the site" : " · draft"}` });
      } else setMsg({ tone: "error", text: r.error ?? "Failed" });
    });

  // ctrl/cmd + s
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const images = (a.images ?? []).map((im) => ({ id: im.mediaId, img: byId.get(im.mediaId) })).filter((x) => x.img);
  const priceEuros = a.priceCents == null ? "" : String(a.priceCents / 100);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="grid gap-6">
        <Card title="Text">
          <div className="grid gap-5">
            <LocalizedField
              label="Title"
              value={a.title ?? {}}
              max={200}
              onChange={(v) => {
                set("title", v);
                if (!slugTouched && v.lv) set("slug", slugify(v.lv));
              }}
            />
            <LocalizedField label="Caption" hint="one line under the title" value={a.caption ?? {}} max={300} onChange={(v) => set("caption", v)} />
            <LocalizedField label="Story" multiline rows={4} value={a.story ?? {}} onChange={(v) => set("story", v)} />
            <LocalizedField label="How it was made" multiline rows={3} value={a.process ?? {}} onChange={(v) => set("process", v)} />
            <LocalizedField label="Description" hint="optional, longer" multiline rows={3} value={a.description ?? {}} onChange={(v) => set("description", v)} />
          </div>
        </Card>

        <Card title={`Images (${images.length})`} actions={<MediaPicker media={media} onPick={(ids) => set("images", [...(a.images ?? []), ...ids.filter((i) => !(a.images ?? []).some((x) => x.mediaId === i)).map((mediaId) => ({ mediaId }))])} />}>
          {images.length ? (
            <Sortable
              grid
              items={images}
              onChange={(next) => set("images", next.map((n) => ({ mediaId: n.id })))}
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
              render={(im, handle) => (
                <div className="rounded-xl border border-soot/10 bg-paper p-2">
                  <ArtImage image={im.img!} locale="en" sizes="200px" fill className="aspect-square rounded-lg" />
                  <div className="mt-2 flex items-center justify-between gap-1">
                    {handle}
                    <span className="truncate text-[12px] text-ink-3">{images[0]?.id === im.id ? "Cover" : (im.img!.alt.lv ?? "no alt text")}</span>
                    <button type="button" onClick={() => set("images", (a.images ?? []).filter((x) => x.mediaId !== im.id))} className="rounded px-2 py-1 text-[12px] text-spray-ink hover:bg-spray/10" aria-label="Remove image">
                      Remove
                    </button>
                  </div>
                </div>
              )}
            />
          ) : (
            <Notice>No images yet. The first image becomes the cover in the gallery.</Notice>
          )}
          <p className="mt-3 text-[12px] text-ink-3">Alt text belongs to the image — edit it in the Media library so it stays correct everywhere.</p>
        </Card>

        <Card title="Details">
          <div className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Year">
                <input type="number" min={1990} max={2100} value={a.year ?? ""} onChange={(e) => set("year", e.target.value ? Number(e.target.value) : null)} className={inputCls} />
              </Field>
              <Field label="Dimensions" hint="e.g. 100 × 100 cm">
                <input value={a.dimensions ?? ""} maxLength={120} onChange={(e) => set("dimensions", e.target.value || null)} className={inputCls} />
              </Field>
              <Field label="Surface">
                <select value={a.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value || null)} className={inputCls}>
                  <option value="">—</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name.en ?? c.name.lv}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <LocalizedField label="Medium" value={a.medium ?? {}} max={200} onChange={(v) => set("medium", v)} />
            <LocalizedField label="Location" value={a.location ?? {}} max={200} onChange={(v) => set("location", v)} />
            {collections.length > 0 && (
              <fieldset>
                <legend className="mb-1.5 text-[13px] font-medium text-ink-2">Collections</legend>
                <div className="flex flex-wrap gap-2">
                  {collections.map((c) => {
                    const on = (a.collectionIds ?? []).includes(c.id);
                    return (
                      <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-full border border-soot/15 px-3 py-1.5 text-[14px] has-[:checked]:border-soot has-[:checked]:bg-soot has-[:checked]:text-paper">
                        <input type="checkbox" className="sr-only" checked={on} onChange={() => set("collectionIds", on ? (a.collectionIds ?? []).filter((x) => x !== c.id) : [...(a.collectionIds ?? []), c.id])} />
                        {c.name.en ?? c.name.lv}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}
          </div>
        </Card>

        <Card title="Sales">
          <div className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Availability">
                <select value={a.availability ?? ""} onChange={(e) => set("availability", (e.target.value || null) as ArtworkInput["availability"])} className={inputCls}>
                  <option value="">Not shown</option>
                  <option value="available">Available</option>
                  <option value="sold">Sold</option>
                  <option value="commission">Commission similar</option>
                </select>
              </Field>
              <Field label="Price (EUR)" hint="leave empty to hide">
                <input type="number" min={0} step="1" inputMode="decimal" value={priceEuros} onChange={(e) => set("priceCents", e.target.value === "" ? null : Math.round(Number(e.target.value) * 100))} className={inputCls} />
              </Field>
            </div>
            <LocalizedField label="Price note" hint='e.g. "on request"' value={a.priceNote ?? {}} max={200} onChange={(v) => set("priceNote", v)} />
          </div>
        </Card>

        <Card title="Search & sharing">
          <div className="grid gap-5">
            <LocalizedField label="SEO title" hint="defaults to the title" value={a.seoTitle ?? {}} max={70} onChange={(v) => set("seoTitle", v)} />
            <LocalizedField label="SEO description" hint="defaults to the story" multiline rows={2} value={a.seoDescription ?? {}} max={170} onChange={(v) => set("seoDescription", v)} />
          </div>
        </Card>
      </div>

      <aside className="grid content-start gap-4 xl:sticky xl:top-6 xl:self-start">
        <Card>
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-ink-2">Status</span>
              <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${a.status === "published" ? "bg-green/20 text-[#146b33]" : "bg-sun/30 text-[#6b5000]"}`}>{a.status}</span>
            </div>
            {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
            {dirty && !msg && <p className="text-[13px] text-ink-3">Unsaved changes · ⌘/Ctrl + S</p>}
            <div className="grid gap-2">
              <Button onClick={() => save()} disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
              {a.status === "draft" ? (
                <Button tone="ghost" onClick={() => save("published")} disabled={pending}>
                  Publish
                </Button>
              ) : (
                <Button tone="ghost" onClick={() => save("draft")} disabled={pending}>
                  Unpublish (back to draft)
                </Button>
              )}
            </div>
            <label className="flex items-center gap-2 text-[14px]">
              <input type="checkbox" checked={Boolean(a.featured)} onChange={(e) => set("featured", e.target.checked)} className="h-4 w-4 accent-soot" />
              Featured
            </label>
            <Field label="URL slug">
              <input
                value={a.slug ?? ""}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value.toLowerCase());
                }}
                className={`${inputCls} font-mono text-[13px]`}
              />
            </Field>
            {a.status === "published" && (
              <a href={publicHref} target="_blank" rel="noopener" className="text-[13px] underline underline-offset-4">
                View on site ↗
              </a>
            )}
          </div>
        </Card>
        <form
          action={deleteArtwork.bind(null, id)}
          onSubmit={(e) => {
            if (!confirm("Delete this artwork? Its images stay in the media library.")) e.preventDefault();
          }}
        >
          <Button tone="danger" type="submit" className="w-full">
            Delete artwork
          </Button>
        </form>
      </aside>
    </div>
  );
}
