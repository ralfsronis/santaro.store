import type { Metadata } from "next";
import { TranslationsEditor } from "@/components/admin/TranslationsEditor";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { dictionary } from "@/lib/i18n/dictionary";

export const metadata: Metadata = { title: "UI translations" };

export default async function TranslationsPage() {
  const { db } = await requireAdmin();
  const { data } = await db.from("translations").select("key, locale, value");
  const o = new Map((data ?? []).map((r) => [`${r.key}|${r.locale}`, r.value]));
  const rows = Object.entries(dictionary).map(([key, d]) => ({
    key,
    defLv: d.lv,
    defEn: d.en,
    lv: o.get(`${key}|lv`) ?? d.lv,
    en: o.get(`${key}|en`) ?? d.en,
  }));
  return (
    <>
      <PageHeader title="UI translations" sub="Buttons, menus, labels and messages. Customised strings are highlighted; clear one to go back to the built-in text." />
      <TranslationsEditor rows={rows} />
    </>
  );
}
