import { Suspense } from "react";

export default function AuthLayout({ children }: LayoutProps<"/admin">) {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-soot px-4 py-16">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex items-center gap-3 text-paper">
          <span
            aria-hidden
            className="block h-10 w-12 bg-spray"
            style={{ mask: "url(/brand/cherry-mark.svg) center / contain no-repeat", WebkitMask: "url(/brand/cherry-mark.svg) center / contain no-repeat" }}
          />
          <span className="display text-[20px]">killa.rary admin</span>
        </div>
        <div className="rounded-2xl bg-paper p-6 sm:p-8">
          <Suspense>{children}</Suspense>
        </div>
      </div>
    </main>
  );
}
