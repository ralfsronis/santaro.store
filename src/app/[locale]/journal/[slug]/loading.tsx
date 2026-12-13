export default function Loading() {
  return (
    <main id="main" aria-busy="true" className="px-4 pb-24 pt-28 sm:px-6 sm:pt-36">
      <div className="mx-auto max-w-[900px]">
        <div className="h-3 w-24 rounded bg-paper-3" />
        <div className="mt-10 h-3 w-32 rounded bg-paper-3" />
        <div className="mt-4 h-24 w-4/5 rounded-lg bg-paper-3" />
      </div>
      <div className="mx-auto mt-12 aspect-[16/9] max-w-[1200px] rounded-2xl bg-paper-3" />
    </main>
  );
}
