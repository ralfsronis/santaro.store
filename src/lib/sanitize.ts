import "server-only";
import sanitizeHtml from "sanitize-html";

/** Allow-list for journal HTML (Tiptap output). Run on save and again on render. */
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "h2", "h3", "h4", "strong", "em", "s", "u", "a", "ul", "ol", "li", "blockquote", "code", "pre", "hr", "br", "img", "figure", "figcaption", "iframe", "div"],
  allowedAttributes: {
    a: ["href", "rel", "target"],
    img: ["src", "alt", "width", "height", "loading", "decoding"],
    iframe: ["src", "width", "height", "allow", "allowfullscreen", "title", "loading"],
    div: ["data-youtube-video"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["https", "http"] },
  allowedIframeHostnames: ["www.youtube-nocookie.com", "www.youtube.com"],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => {
      const target = attribs.href ?? "#";
      const external = /^https?:\/\//.test(target);
      const out: sanitizeHtml.Attributes = external ? { href: target, target: "_blank", rel: "noopener noreferrer" } : { href: target };
      return { tagName, attribs: out };
    },
    img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy", decoding: "async" } }),
    iframe: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
  },
};

export function sanitizePostHtml(html: string): string {
  return sanitizeHtml(html, OPTIONS);
}
