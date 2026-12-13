export default function Loading() {
  return (
    <div aria-busy="true" className="animate-pulse">
      <div className="h-8 w-56 rounded-lg bg-paper-3" />
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-paper-2" />
        ))}
      </div>
      <div className="mt-6 h-64 rounded-2xl bg-paper-2" />
    </div>
  );
}
