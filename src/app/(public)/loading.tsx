export default function PublicLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-6 py-20">
      <div className="space-y-4">
        <div className="bg-muted/60 h-6 w-48 animate-pulse rounded-full" />
        <div className="bg-muted/60 h-12 max-w-2xl animate-pulse rounded-lg" />
        <div className="bg-muted/40 h-5 max-w-xl animate-pulse rounded-md" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="bg-card/60 h-24 animate-pulse rounded-xl border" />
        <div className="bg-card/60 h-24 animate-pulse rounded-xl border" />
        <div className="bg-card/60 h-24 animate-pulse rounded-xl border" />
      </div>
    </div>
  );
}
