"use client";

import { useActionState, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useClientValue } from "@/lib/use-client";
import { submitCommission } from "@/app/[locale]/about/actions";
import {
  ATTACHMENT_MAX,
  ATTACHMENT_TYPES,
  PROJECT_TYPES,
  type CommissionField,
  type CommissionState,
  type ProjectType,
} from "@/lib/forms/commission-shared";

// Instant client-side checks need zod; it loads when the visitor first touches the form
// (the server validates everything regardless), so the About page doesn't ship it upfront.
type Schema = (typeof import("@/lib/forms/commission"))["commissionSchema"];
let schema: Schema | null = null;
const schemaReady = () => import("@/lib/forms/commission").then((m) => (schema = m.commissionSchema));
const loadSchema = () => void schemaReady();
import type { Locale } from "@/lib/i18n/config";
import { play } from "@/lib/sound";

type Props = {
  locale: Locale;
  dict: Record<string, string>;
  artworks: Record<string, string>; // slug → title, for the "about this piece" prefill
  dmUrl: string;
};

const initial: CommissionState = { status: "idle" };

export function CommissionForm({ locale, dict, artworks, dmUrl }: Props) {
  const [state, action, pending] = useActionState(submitCommission, initial);
  const [errors, setErrors] = useState<Partial<Record<CommissionField, string>>>({});
  const startedAt = useRef(0);
  const stamp = useRef<HTMLInputElement>(null);
  const [artwork, setArtwork] = useState("");
  const [type, setType] = useState<ProjectType | "">("");
  const [file, setFile] = useState<File | null>(null);
  const [dissolving, setDissolving] = useState(false);
  const [message, setMessage] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const id = useId();

  // error shake without remounting (keeps what the visitor typed)
  const shake = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    form.current?.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(0)" }],
      { duration: 360, easing: "cubic-bezier(.23,1,.32,1)" },
    );
  };

  // time trap: starts once the form is mounted in the browser
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  // prefill from ?darbs= / ?work= (read after hydration so the page itself stays static)
  const search = useClientValue(() => window.location.search);
  const [prefilled, setPrefilled] = useState(false);
  if (search !== null && !prefilled) {
    setPrefilled(true);
    const q = new URLSearchParams(search);
    const slug = q.get("darbs") ?? q.get("work") ?? "";
    if (slug && artworks[slug]) {
      setArtwork(slug);
      setType("canvas");
    }
  }

  // a service row was picked further up the page
  useEffect(() => {
    const on = (e: Event) => {
      const v = (e as CustomEvent<string>).detail;
      if ((PROJECT_TYPES as readonly string[]).includes(v)) setType(v as ProjectType);
    };
    // plain links elsewhere on the page can carry data-project-type too
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[data-project-type]");
      const v = a?.getAttribute("data-project-type");
      if (v && (PROJECT_TYPES as readonly string[]).includes(v)) setType(v as ProjectType);
    };
    window.addEventListener("kr:project-type", on);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("kr:project-type", on);
      document.removeEventListener("click", onClick);
    };
  }, []);

  // server result → state (adjusted during render) …
  const [handled, setHandled] = useState(state);
  if (handled !== state) {
    setHandled(state);
    if (state.status === "invalid") setErrors(state.fields);
    if (state.status === "success") {
      setFile(null);
      setMessage("");
      setType("");
      setArtwork("");
      setErrors({});
    }
  }
  // … and side effects (sound, motion, DOM reset)
  useEffect(() => {
    if (state.status === "invalid") {
      shake();
      play("error");
    } else if (state.status === "success") {
      play("success");
      form.current?.reset();
    } else if (state.status === "error" || state.status === "rate_limited") {
      play("error");
    }
  }, [state]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (!schema) {
      // checks not loaded yet (submitted instantly): load them, then submit again
      e.preventDefault();
      const el = e.currentTarget;
      void schemaReady().then(() => el.requestSubmit());
      return;
    }
    if (stamp.current) stamp.current.value = String(startedAt.current);
    const fd = new FormData(e.currentTarget);
    const next: Partial<Record<CommissionField, string>> = {};
    const r = schema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")));
    if (!r.success) for (const i of r.error.issues) next[i.path[0] as CommissionField] ??= i.message;
    if (file && (file.size > ATTACHMENT_MAX || !ATTACHMENT_TYPES.includes(file.type))) next.attachment = "form.err.file";
    setErrors(next);
    if (Object.keys(next).length) {
      e.preventDefault();
      shake();
      play("error");
      const first = Object.keys(next)[0];
      form.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
    }
  };

  const clearFile = () => {
    setDissolving(true);
    setTimeout(() => {
      setFile(null);
      setDissolving(false);
      if (fileInput.current) fileInput.current.value = "";
    }, 320);
  };

  const err = (f: CommissionField) =>
    errors[f] ? (
      <p id={`${id}-${f}-err`} className="mt-2 text-[14px] text-spray-ink" role="alert">
        {dict[errors[f]!] ?? dict["form.error"]}
      </p>
    ) : null;
  const aria = (f: CommissionField) => ({
    "aria-invalid": errors[f] ? true : undefined,
    "aria-describedby": errors[f] ? `${id}-${f}-err` : undefined,
    "data-field": f,
  });
  const input =
    "w-full rounded-xl border border-soot/15 bg-paper px-4 py-3.5 text-[17px] text-soot outline-none transition-[border-color,box-shadow] duration-[var(--duration-ui)] placeholder:text-ink-3 focus:border-soot focus:shadow-[0_0_0_4px_rgb(255_52_23/0.18)] aria-[invalid=true]:border-spray-ink";

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-start gap-6 rounded-3xl bg-paper p-8 text-soot sm:p-12" role="status">
        <svg viewBox="0 0 52 52" className="h-16 w-16" aria-hidden>
          <circle cx="26" cy="26" r="24" fill="var(--color-green)" className="pop-in" />
          <path d="M15 27 l7 7 l15 -16" fill="none" stroke="var(--color-soot)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" className="draw-check" />
        </svg>
        <p className="display text-[clamp(32px,5vw,56px)]">{dict["form.sent"]}</p>
        <p className="max-w-[44ch] text-[18px] leading-snug">{dict["form.success"]}</p>
      </div>
    );
  }

  return (
    <form
      ref={form}
      action={action}
      onSubmit={onSubmit}
      onFocus={loadSchema}
      onPointerEnter={loadSchema}
      noValidate
      className="relative grid gap-5 rounded-3xl bg-paper p-5 text-soot sm:grid-cols-2 sm:p-8"
    >
      <input type="hidden" name="locale" value={locale} />
      <input ref={stamp} type="hidden" name="started_at" defaultValue="" />
      <input type="hidden" name="artwork" value={artwork} />
      {/* honeypot: hidden from people and assistive tech */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      {artwork && (
        <p className="meta flex items-center gap-2 sm:col-span-2">
          <span className="rounded-full bg-sun px-2.5 py-1 text-soot">{artworks[artwork]}</span>
          <button type="button" className="underline underline-offset-4" onClick={() => setArtwork("")}>
            {dict["form.clear"]}
          </button>
        </p>
      )}

      <div>
        <label htmlFor={`${id}-name`} className="meta mb-2 block text-ink-2">
          {dict["form.name"]}
        </label>
        <input id={`${id}-name`} name="name" autoComplete="name" required maxLength={120} className={input} {...aria("name")} />
        {err("name")}
      </div>
      <div>
        <label htmlFor={`${id}-email`} className="meta mb-2 block text-ink-2">
          {dict["form.email"]}
        </label>
        <input id={`${id}-email`} name="email" type="email" inputMode="email" autoComplete="email" required maxLength={254} className={input} {...aria("email")} />
        {err("email")}
      </div>

      <fieldset className="sm:col-span-2" {...aria("projectType")} tabIndex={-1}>
        <legend className="meta mb-3 text-ink-2">{dict["form.type"]}</legend>
        <div className="flex flex-wrap gap-2">
          {PROJECT_TYPES.map((p) => (
            <label key={p} className="relative">
              <input
                type="radio"
                name="projectType"
                value={p}
                checked={type === p}
                onChange={() => {
                  setType(p);
                  play("tick");
                }}
                className="peer sr-only"
              />
              <span className="flex h-10 cursor-pointer items-center rounded-full border border-soot/15 px-4 text-[15px] transition-[background-color,color,transform] duration-[var(--duration-ui)] ease-[var(--ease-out)] peer-checked:border-soot peer-checked:bg-soot peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-spray active:scale-[0.97]">
                {dict[`form.type.${p}`]}
              </span>
            </label>
          ))}
        </div>
        {err("projectType")}
      </fieldset>

      <div className="sm:col-span-2">
        <div className="mb-2 flex items-baseline justify-between gap-4">
          <label htmlFor={`${id}-message`} className="meta text-ink-2">
            {dict["form.message"]}
          </label>
          <span className="meta tabular-nums text-ink-3" aria-hidden>
            {message.length}/5000
          </span>
        </div>
        <textarea
          id={`${id}-message`}
          name="message"
          rows={5}
          required
          minLength={10}
          maxLength={5000}
          placeholder={dict["form.messageHint"]}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={`${input} resize-y`}
          {...aria("message")}
        />
        {err("message")}
      </div>

      <div>
        <label htmlFor={`${id}-budget`} className="meta mb-2 block text-ink-2">
          {dict["form.budget"]}
        </label>
        <input id={`${id}-budget`} name="budget" maxLength={120} className={input} />
      </div>

      <div>
        <span className="meta mb-2 block text-ink-2">{dict["form.attachment"]}</span>
        {file ? (
          <div
            className={`flex h-[54px] items-center justify-between gap-3 rounded-xl border border-soot/15 px-4 transition-[opacity,filter,transform] duration-300 ease-[var(--ease-out)] ${dissolving ? "scale-[0.98] opacity-0 blur-[6px]" : ""}`}
          >
            <span className="truncate text-[15px]">{file.name}</span>
            <button type="button" onClick={clearFile} className="meta shrink-0 rounded-full px-2 py-1 underline underline-offset-4">
              {dict["form.clear"]}
            </button>
          </div>
        ) : null}
        <label
          className={`${file ? "sr-only" : "flex"} h-[54px] cursor-pointer items-center rounded-xl border border-dashed border-soot/25 px-4 text-[15px] text-ink-2 transition-colors hover:border-soot focus-within:border-soot`}
        >
          <input
            ref={fileInput}
            type="file"
            name="attachment"
            accept={ATTACHMENT_TYPES.join(",")}
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            {...aria("attachment")}
          />
          <span aria-hidden className="mr-2 text-spray">+</span>
          {dict["form.attachmentHint"]}
        </label>
        {err("attachment")}
      </div>

      <div className="sm:col-span-2">
        <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
          <input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 shrink-0 accent-soot" {...aria("consent")} />
          <span>{dict["form.consent"]}</span>
        </label>
        {err("consent")}
      </div>

      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="group inline-flex h-14 items-center gap-3 rounded-full bg-spray px-7 text-[17px] font-medium text-soot transition-[transform,background-color] duration-[var(--duration-tap)] ease-[var(--ease-out)] hover:bg-soot hover:text-paper active:scale-[0.97] disabled:cursor-progress disabled:opacity-80"
        >
          {pending ? (
            <>
              <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
              {dict["form.sending"]}
            </>
          ) : (
            <>
              {dict["form.submit"]}
              <span aria-hidden className="transition-transform duration-[var(--duration-ui)] ease-[var(--ease-out)] group-hover:translate-x-1">
                →
              </span>
            </>
          )}
        </button>
        <a href={dmUrl} target="_blank" rel="noopener noreferrer" className="text-[15px] underline underline-offset-4">
          {dict["about.dmCta"]}
        </a>
        <p aria-live="polite" className="w-full text-[15px] text-spray-ink empty:hidden">
          {state.status === "error" ? dict["form.error"] : state.status === "rate_limited" ? dict["form.rateLimited"] : ""}
        </p>
      </div>
    </form>
  );
}
