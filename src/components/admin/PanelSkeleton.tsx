/** Shown while an admin page waits for its data (each route segment has its own boundary). */
export function PanelSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse">
      <div className="h-8 w-56 rounded-lg bg-paper-3" />
      <div className="mt-2 h-4 w-80 max-w-full rounded bg-paper-2" />
      <div className="mt-6 grid gap-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-16 rounded-2xl bg-paper-2" />
        ))}
      </div>
    </div>
  );
}
