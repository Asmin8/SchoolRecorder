export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="space-y-2.5">
        <div className="h-5 w-32 rounded-full bg-slate-200" />
        <div className="h-8 w-72 rounded-xl bg-slate-200 sm:w-96" />
        <div className="h-4 w-64 rounded-lg bg-slate-200/80 sm:w-80" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="card-surface p-5 space-y-3">
            <div className="h-4 w-24 rounded bg-slate-200" />
            <div className="h-8 w-16 rounded-lg bg-slate-200" />
            <div className="h-3 w-32 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="card-surface p-6 space-y-4">
        <div className="h-5 w-48 rounded bg-slate-200" />
        <div className="space-y-3">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-14 w-full rounded-xl bg-slate-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
