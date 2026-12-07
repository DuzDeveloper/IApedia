export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-4" aria-label="Cargando panel">
      <div className="h-8 w-56 animate-pulse rounded-retro bg-panel-alt" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-24 animate-pulse rounded-retro border border-line bg-panel-alt"
          />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-retro border border-line bg-panel-alt" />
    </div>
  );
}
