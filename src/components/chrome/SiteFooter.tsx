import Link from "next/link";
import { getPosts, getSettings, getTranslationOverrides, getYear } from "@/lib/data/public";
import { buildDict } from "@/lib/i18n/dictionary";
import { href, t, type Locale } from "@/lib/i18n/config";

export async function SiteFooter({ locale, tone = "soot" }: { locale: Locale; tone?: "soot" | "paper" }) {
  const [s, overrides, posts, year] = await Promise.all([getSettings(), getTranslationOverrides(), getPosts(), getYear()]);
  const d = buildDict(locale, overrides);
  const dark = tone === "soot";
  return (
    <footer className={`${dark ? "bg-soot text-paper" : "bg-paper text-soot"} px-4 pb-24 pt-16 sm:px-6 sm:pb-10`}>
      <div className="flex flex-col gap-12 lg:flex-row lg:items-end lg:justify-between">
        <p className="display max-w-[12ch] text-[clamp(40px,7vw,104px)]">{t(s.footerTag, locale)}</p>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-2 text-[15px] sm:grid-cols-3">
          <Link href={href(locale, "home")} className="hover:text-spray">
            {d["nav.home"]}
          </Link>
          <Link href={href(locale, "about")} className="hover:text-spray">
            {d["nav.about"]}
          </Link>
          <Link href={href(locale, "gallery")} className="hover:text-spray">
            {d["nav.gallery"]}
          </Link>
          {posts.length > 0 && (
            <Link href={href(locale, "journal")} className="hover:text-spray">
              {d["nav.journal"]}
            </Link>
          )}
          <Link href={`${href(locale, "about")}#commission`} className="hover:text-spray">
            {d["nav.contact"]}
          </Link>
          <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-spray">
            Instagram ↗
          </a>
        </nav>
      </div>
      <div className={`meta mt-14 flex flex-wrap justify-between gap-3 border-t pt-5 ${dark ? "border-paper/15 text-fog" : "border-soot/10 text-ink-3"}`}>
        <span>
          © {year} {s.artistName} · {t(s.location, locale)}
        </span>
        <span>{t(s.shipping, locale)}</span>
      </div>
    </footer>
  );
}
