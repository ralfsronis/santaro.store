/**
 * Site settings are free-form JSON in the database, but the public pages expect the exact
 * shape of the seed defaults. Every save is checked against that shape so a bad edit can't
 * take a page down.
 */
const MAX_TEXT = 6000;
const MAX_ITEMS = 60;

export const isLocalizedShape = (v: unknown): v is { lv: string; en: string } =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).sort().join() === "en,lv";

export function conforms(value: unknown, template: unknown, path = ""): string | null {
  if (typeof template === "string") {
    if (typeof value !== "string") return `${path}: expected text`;
    if (value.length > MAX_TEXT) return `${path}: too long`;
    return null;
  }
  if (Array.isArray(template)) {
    if (!Array.isArray(value)) return `${path}: expected a list`;
    if (value.length > MAX_ITEMS) return `${path}: too many items`;
    for (let i = 0; i < value.length; i++) {
      const err = conforms(value[i], template[0], `${path}[${i}]`);
      if (err) return err;
    }
    return null;
  }
  if (template && typeof template === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) return `${path}: expected a group`;
    const t = template as Record<string, unknown>;
    const v = value as Record<string, unknown>;
    for (const k of Object.keys(v)) if (!(k in t)) return `${path}.${k}: unknown field`;
    for (const k of Object.keys(t)) {
      const err = conforms(v[k], t[k], path ? `${path}.${k}` : k);
      if (err) return err;
    }
    return null;
  }
  return `${path}: unsupported`;
}

/** An empty value with the template's shape, for "add item". */
export function blank(template: unknown): unknown {
  if (typeof template === "string") return "";
  if (Array.isArray(template)) return [];
  if (template && typeof template === "object") return Object.fromEntries(Object.entries(template).map(([k, v]) => [k, blank(v)]));
  return null;
}

export const snake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
export const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
