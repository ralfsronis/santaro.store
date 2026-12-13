import { z } from "zod";
import { PROJECT_TYPES } from "./commission-shared";

export * from "./commission-shared";

/** Shared by the client (instant feedback) and the server action (authoritative). Messages are dictionary keys. */
export const commissionSchema = z.object({
  name: z.string().trim().min(1, "form.err.name").max(120, "form.err.name"),
  email: z.string().trim().max(254, "form.err.email").pipe(z.email("form.err.email")),
  projectType: z.enum(PROJECT_TYPES, { error: "form.err.type" }),
  message: z.string().trim().min(10, "form.err.message").max(5000, "form.err.message"),
  budget: z.string().trim().max(120).optional().transform((v) => v || undefined),
  artwork: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{1,80}$/)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  consent: z.literal("on", { error: "form.err.consent" }),
  locale: z.enum(["lv", "en"]),
});
