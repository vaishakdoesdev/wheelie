export function LoadingSkeleton({
  rows = 3,
  heightClass = 'h-12',
}: {
  rows?: number;
  heightClass?: string;
}) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className={`w-full rounded-lg animate-pulse ${heightClass}`}
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        />
      ))}
    </div>
  );
}
