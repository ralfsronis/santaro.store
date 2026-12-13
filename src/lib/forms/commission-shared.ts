/** Constants and types for the commission form — no zod here, so the client can import them for free. */
export const PROJECT_TYPES = ["mural", "interior", "live", "canvas", "apparel", "car", "masterclass", "other"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const ATTACHMENT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const ATTACHMENT_MAX = 10 * 1024 * 1024;

export type CommissionField = "name" | "email" | "projectType" | "message" | "budget" | "consent" | "attachment";

export type CommissionState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "invalid"; fields: Partial<Record<CommissionField, string>> }
  | { status: "rate_limited" }
  | { status: "error" };
