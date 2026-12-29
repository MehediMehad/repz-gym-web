import { TableSkeleton } from '@/components/shared/TableSkeleton';

export default function MemberLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="bg-muted/60 h-7 w-48 animate-pulse rounded-md" />
        <div className="bg-muted/40 h-4 w-64 animate-pulse rounded-md" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-card/60 h-24 animate-pulse rounded-xl border" />
        <div className="bg-card/60 h-24 animate-pulse rounded-xl border" />
        <div className="bg-card/60 h-24 animate-pulse rounded-xl border" />
        <div className="bg-card/60 h-24 animate-pulse rounded-xl border" />
      </div>
      <div className="bg-card/60 rounded-xl border p-6">
        <TableSkeleton rows={4} columns={4} />
      </div>
    </div>
  );
}
