"use client";

import type { JSONContent } from "@tiptap/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { deletePost, savePost } from "@/app/admin/(panel)/journal/actions";
import { ArtImage } from "@/components/ui/ArtImage";
import { slugify } from "@/lib/admin/l10n";
import type { PostInput } from "@/lib/admin/schemas";
import type { MediaImage } from "@/lib/media";
import { LocalizedField } from "./fields";
import { MediaPicker } from "./MediaPicker";
import { EditorContent, Toolbar, useRichText } from "./RichText";
import { Button, Card, Field, inputCls, Notice } from "./ui";

type Lang = "lv" | "en";
const toLocalInput = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
};

export function PostEditor({
  id,
  initial,
  media,
  artworks,
  publicHref,
}: {
  id: string;
  initial: PostInput;
  media: MediaImage[];
  artworks: { id: string; title: string }[];
  publicHref: string;
}) {
  const [p, setP] = useState<PostInput>(initial);
  const [lang, setLang] = useState<Lang>("lv");
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [slugTouched, setSlugTouched] = useState(initial.status !== "draft");
  const [pending, start] = useTransition();
  const latest = useRef(p);
  useEffect(() => {
    latest.current = p;
  }, [p]);
  const [openedAt] = useState(() => Date.now());

  const set = useCallback(<K extends keyof PostInput>(k: K, v: PostInput[K]) => {
    setP((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  }, []);

  const onBody = (l: Lang) => (json: JSONContent, html: string) => {
    setP((prev) => ({ ...prev, content: { ...prev.content, [l]: json }, contentHtml: { ...prev.contentHtml, [l]: html } }));
    setDirty(true);
  };
  const lv = useRichText((initial.content?.lv as JSONContent) ?? null, onBody("lv"));
  const en = useRichText((initial.content?.en as JSONContent) ?? null, onBody("en"));

  const save = useCallback(
    (override?: Partial<PostInput>, autosave = false) =>
      start(async () => {
        const next = { ...latest.current, ...override };
        const r = await savePost(id, next, { autosave });
        if (r.ok) {
          setP(next);
          setDirty(false);
          const t = new Date(r.savedAt!).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          setMsg({ tone: autosave ? "info" : "ok", text: `${autosave ? "Autosaved" : "Saved"} ${t}` });
        } else setMsg({ tone: "error", text: r.error ?? "Failed" });
      }),
    [id],
  );

  // drafts save themselves 2.5 s after the last change; live posts wait for an explicit save
  useEffect(() => {
    if (!dirty || p.status !== "draft") return;
    const t = setTimeout(() => save(undefined, true), 2500);
    return () => clearTimeout(t);
  }, [p, dirty, save]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [save]);

  const cover = useMemo(() => media.find((m) => m.id === p.coverId) ?? null, [media, p.coverId]);
  const future = p.publishedAt ? new Date(p.publishedAt).getTime() > openedAt : false;

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="grid gap-6">
        <Card>
          <div className="grid gap-5">
            <LocalizedField
              label="Title"
              value={p.title ?? {}}
              max={200}
              onChange={(v) => {
                set("title", v);
                if (!slugTouched && v.lv) set("slug", slugify(v.lv));
              }}
            />
            <LocalizedField label="Excerpt" hint="shown in the list and in search results" multiline rows={2} max={400} value={p.excerpt ?? {}} onChange={(v) => set("excerpt", v)} />
          </div>
        </Card>

        <section className="overflow-hidden rounded-2xl border border-soot/10 bg-white">
          <div className="flex items-center gap-1 border-b border-soot/10 px-3 pt-3" role="tablist" aria-label="Language">
            {(["lv", "en"] as const).map((l) => (
              <button
                key={l}
                type="button"
                role="tab"
                aria-selected={lang === l}
                onClick={() => setLang(l)}
                className="rounded-t-lg border border-b-0 border-transparent px-4 py-2 text-[14px] font-medium text-ink-3 aria-selected:border-soot/10 aria-selected:bg-white aria-selected:text-soot"
              >
                {l === "lv" ? "Latviešu" : "English"}
              </button>
            ))}
          </div>
          {(["lv", "en"] as const).map((l) => (
            <div key={l} role="tabpanel" hidden={lang !== l}>
              <Toolbar editor={l === "lv" ? lv : en} media={media} locale={l} />
              <EditorContent editor={l === "lv" ? lv : en} />
            </div>
          ))}
        </section>

        <Card title="Search & sharing">
          <div className="grid gap-5">
            <LocalizedField label="SEO title" hint="defaults to the title" value={p.seoTitle ?? {}} max={70} onChange={(v) => set("seoTitle", v)} />
            <LocalizedField label="SEO description" hint="defaults to the excerpt" multiline rows={2} max={170} value={p.seoDescription ?? {}} onChange={(v) => set("seoDescription", v)} />
          </div>
        </Card>
      </div>

      <aside className="grid content-start gap-4 xl:sticky xl:top-6 xl:self-start">
        <Card>
          <div className="grid gap-4">
            {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
            {dirty && p.status !== "draft" && <p className="text-[13px] text-ink-3">Unsaved changes to a live post · ⌘/Ctrl + S</p>}
            <Field label="Status">
              <select
                value={p.status}
                onChange={(e) => {
                  const s = e.target.value as PostInput["status"];
                  set("status", s);
                  if (s !== "draft" && !p.publishedAt) set("publishedAt", new Date().toISOString());
                }}
                className={inputCls}
              >
                <option value="draft">Draft (private)</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
              </select>
            </Field>
            {p.status !== "draft" && (
              <Field label="Publish date" hint={future ? "goes live then" : "live"}>
                <input
                  type="datetime-local"
                  value={toLocalInput(p.publishedAt)}
                  onChange={(e) => set("publishedAt", e.target.value ? new Date(e.target.value).toISOString() : null)}
                  className={inputCls}
                />
              </Field>
            )}
            <Button onClick={() => save()} disabled={pending}>
              {pending ? "Saving…" : p.status === "draft" ? "Save draft" : "Save & update site"}
            </Button>
            <Link href={`/admin/journal/${id}/preview?l=${lang}`} target="_blank" className="text-center text-[13px] underline underline-offset-4">
              Preview last saved version ↗
            </Link>
            {p.status !== "draft" && !future && (
              <a href={publicHref} target="_blank" rel="noopener" className="text-center text-[13px] underline underline-offset-4">
                View on site ↗
              </a>
            )}
            <Field label="URL slug">
              <input
                value={p.slug ?? ""}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value.toLowerCase());
                }}
                className={`${inputCls} font-mono text-[13px]`}
              />
            </Field>
          </div>
        </Card>

        <Card title="Cover image" actions={<MediaPicker media={media} multiple={false} label={cover ? "Change" : "Choose"} onPick={([idPick]) => set("coverId", idPick ?? null)} />}>
          {cover ? (
            <div className="grid gap-2">
              <ArtImage image={cover} locale="en" sizes="300px" className="rounded-lg" />
              <button type="button" className="text-left text-[13px] text-spray-ink" onClick={() => set("coverId", null)}>
                Remove cover
              </button>
            </div>
          ) : (
            <p className="text-[13px] text-ink-3">Optional. Used in the list, at the top of the post and for social sharing.</p>
          )}
        </Card>

        <Card title="Artworks in this story">
          <div className="grid max-h-64 gap-1 overflow-y-auto pr-1">
            {artworks.map((a) => {
              const on = (p.artworkIds ?? []).includes(a.id);
              return (
                <label key={a.id} className="flex items-center gap-2 text-[14px]">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => set("artworkIds", on ? (p.artworkIds ?? []).filter((x) => x !== a.id) : [...(p.artworkIds ?? []), a.id])}
                    className="h-4 w-4 accent-soot"
                  />
                  {a.title}
                </label>
              );
            })}
          </div>
          <p className="mt-2 text-[12px] text-ink-3">Linked posts also appear on those artwork pages.</p>
        </Card>

        <form
          action={deletePost.bind(null, id)}
          onSubmit={(e) => {
            if (!confirm("Delete this post permanently?")) e.preventDefault();
          }}
        >
          <Button tone="danger" type="submit" className="w-full">
            Delete post
          </Button>
        </form>
      </aside>
    </div>
  );
}
