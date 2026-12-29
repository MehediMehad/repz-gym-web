interface TableSkeletonProps {
  rows?: number;
  columns?: number;
}

export function TableSkeleton({ rows = 5, columns = 5 }: TableSkeletonProps) {
  return (
    <div aria-busy="true" aria-label="Loading data" className="space-y-3">
      <div className="bg-muted/60 h-4 w-full animate-pulse rounded" />
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div
          key={rowIndex}
          className="grid gap-4 border-t pt-3"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }).map((__, colIndex) => (
            <div key={colIndex} className="bg-muted/40 h-5 animate-pulse rounded" />
          ))}
        </div>
      ))}
    </div>
  );
}
