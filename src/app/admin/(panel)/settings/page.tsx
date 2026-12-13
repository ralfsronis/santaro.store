import type { Metadata } from "next";
import { siteSettings } from "@/content/seed-content";
import { ServicesEditor } from "@/components/admin/ServicesEditor";
import { SettingsEditor } from "@/components/admin/SettingsEditor";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { camel, conforms } from "@/lib/admin/shape";

export const metadata: Metadata = { title: "Site content" };

export default async function SettingsPage() {
  const { db } = await requireAdmin();
  const [{ data: rows }, { data: services }] = await Promise.all([
    db.from("site_settings").select("key, value"),
    db.from("services").select("id, slug, title, detail, status").order("sort_order"),
  ]);
  const { services: _s, ...template } = siteSettings;
  void _s;
  const values: Record<string, unknown> = { ...template };
  // Only take stored values that still match the expected shape; the rest fall back to defaults.
  for (const r of rows ?? []) {
    const k = camel(r.key);
    if (k in template && !conforms(r.value, template[k as keyof typeof template])) values[k] = r.value;
  }
  return (
    <>
      <PageHeader title="Site content" sub="Texts on the About page, footer and search previews. Both languages side by side." />
      <div className="grid gap-6">
        <ServicesEditor initial={(services ?? []).map((s) => ({ ...s, key: s.id, title: { lv: s.title.lv ?? "", en: s.title.en ?? "" }, detail: { lv: s.detail.lv ?? "", en: s.detail.en ?? "" }, status: s.status as "draft" | "published" }))} />
        <SettingsEditor initial={values as never} template={template as never} />
      </div>
    </>
  );
}
