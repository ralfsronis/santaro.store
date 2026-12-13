"use client";

import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import { useEffect, useReducer } from "react";
import { largestUrl, type MediaImage } from "@/lib/media";
import { MediaPicker } from "./MediaPicker";

export function useRichText(initial: JSONContent | null, onChange: (json: JSONContent, html: string) => void) {
  return useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        codeBlock: false,
        link: { openOnClick: false, autolink: true, protocols: ["mailto"], HTMLAttributes: { rel: "noopener noreferrer" } },
      }),
      Image.configure({ inline: false }),
      Youtube.configure({ nocookie: true, controls: true, modestBranding: true }),
    ],
    content: initial ?? "",
    editorProps: { attributes: { class: "prose-journal min-h-[320px] px-4 py-4 outline-none" } },
    onUpdate: ({ editor }) => onChange(editor.getJSON(), editor.getHTML()),
  });
}

function Tool({ on, label, run, children }: { on?: boolean; label: string; run: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={on} onMouseDown={(e) => e.preventDefault()} onClick={run} className="grid h-8 min-w-8 place-items-center rounded-md px-2 text-[13px] font-medium hover:bg-paper-2 aria-pressed:bg-soot aria-pressed:text-paper">
      {children}
    </button>
  );
}

export function Toolbar({ editor, media, locale }: { editor: Editor | null; media: MediaImage[]; locale: "lv" | "en" }) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    if (!editor) return;
    editor.on("transaction", force);
    return () => {
      editor.off("transaction", force);
    };
  }, [editor]);
  if (!editor) return <div className="h-10 border-b border-soot/10" />;
  const c = () => editor.chain().focus();
  const link = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL (https://… or /galerija/…)", prev ?? "https://");
    if (url === null) return;
    if (url === "") return c().unsetLink().run();
    if (!/^(https?:\/\/|mailto:|\/)/.test(url)) return alert("Use a full https:// address, mailto: or a site path starting with /");
    c().extendMarkRange("link").setLink({ href: url }).run();
  };
  const video = () => {
    const url = window.prompt("YouTube URL");
    if (url && /youtu\.?be/.test(url)) editor.commands.setYoutubeVideo({ src: url });
  };
  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-soot/10 bg-white/95 p-1.5 backdrop-blur">
      <Tool label="Heading" on={editor.isActive("heading", { level: 2 })} run={() => c().toggleHeading({ level: 2 }).run()}>H2</Tool>
      <Tool label="Subheading" on={editor.isActive("heading", { level: 3 })} run={() => c().toggleHeading({ level: 3 }).run()}>H3</Tool>
      <span className="mx-1 h-5 w-px bg-soot/10" />
      <Tool label="Bold" on={editor.isActive("bold")} run={() => c().toggleBold().run()}><b>B</b></Tool>
      <Tool label="Italic" on={editor.isActive("italic")} run={() => c().toggleItalic().run()}><i>I</i></Tool>
      <Tool label="Underline" on={editor.isActive("underline")} run={() => c().toggleUnderline().run()}><u>U</u></Tool>
      <Tool label="Link" on={editor.isActive("link")} run={link}>Link</Tool>
      <span className="mx-1 h-5 w-px bg-soot/10" />
      <Tool label="Bullet list" on={editor.isActive("bulletList")} run={() => c().toggleBulletList().run()}>• List</Tool>
      <Tool label="Numbered list" on={editor.isActive("orderedList")} run={() => c().toggleOrderedList().run()}>1. List</Tool>
      <Tool label="Quote" on={editor.isActive("blockquote")} run={() => c().toggleBlockquote().run()}>“ ”</Tool>
      <Tool label="Divider" run={() => c().setHorizontalRule().run()}>—</Tool>
      <span className="mx-1 h-5 w-px bg-soot/10" />
      <MediaPicker
        media={media}
        multiple={false}
        label="Image"
        onPick={([id]) => {
          const m = media.find((x) => x.id === id);
          if (m) c().setImage({ src: largestUrl(m), alt: m.alt[locale] ?? m.alt.lv ?? "" }).run();
        }}
      />
      <Tool label="YouTube video" run={video}>Video</Tool>
      <span className="ml-auto" />
      <Tool label="Undo" run={() => c().undo().run()}>↶</Tool>
      <Tool label="Redo" run={() => c().redo().run()}>↷</Tool>
    </div>
  );
}

export { EditorContent };
