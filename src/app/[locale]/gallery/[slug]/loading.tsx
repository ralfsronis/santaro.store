/** App Shell for artwork pages: matches the real layout so nothing jumps when it streams in. */
export default function Loading() {
  return (
    <main id="main" aria-busy="true" className="px-4 pb-24 pt-28 sm:px-6">
      <div className="h-4 w-40 rounded bg-paper-3" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.35fr_1fr]">
        <div className="aspect-[4/5] rounded-2xl bg-paper-3" />
        <div className="flex flex-col gap-4">
          <div className="h-3 w-16 rounded bg-paper-3" />
          <div className="h-20 w-4/5 rounded-lg bg-paper-3" />
          <div className="h-5 w-3/5 rounded bg-paper-3" />
          <div className="mt-6 h-40 rounded-xl bg-paper-2" />
        </div>
      </div>
    </main>
  );
}
