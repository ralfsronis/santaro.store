import "server-only";
import { marked } from "marked";
import { sanitizePostHtml } from "@/lib/sanitize";

/** Journal Markdown → safe HTML. A YouTube link on its own line becomes an embedded player. */
export function markdownToHtml(md: string): string {
  const withVideos = md.replace(
    /^\s*https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})\S*\s*$/gm,
    (_, id: string) =>
      `\n<div data-youtube-video><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="YouTube" width="640" height="360" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div>\n`,
  );
  return sanitizePostHtml(marked.parse(withVideos, { async: false, gfm: true }));
}
