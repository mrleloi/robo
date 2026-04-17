interface LoadingStateProps {
  readonly type?: 'table' | 'card' | 'detail';
  readonly rows?: number;
  readonly count?: number;
}

export function LoadingState({ type = 'table', rows = 5, count = 4 }: LoadingStateProps) {
  if (type === 'table') {
    return (
      <div className="space-y-3">
        <div className="h-10 bg-default-100 rounded animate-pulse" />
        {Array.from({ length: rows }, (_, i) => `loading-row-${i + 1}`).map((id) => (
          <div key={id} className="h-12 bg-default-50 rounded animate-pulse" />
        ))}
      </div>
    );
  }
  if (type === 'card') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: count }, (_, i) => `loading-card-${i + 1}`).map((id) => (
          <div key={id} className="h-32 bg-default-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="h-8 w-1/3 bg-default-100 rounded animate-pulse" />
      <div className="h-4 w-2/3 bg-default-50 rounded animate-pulse" />
      <div className="h-64 bg-default-50/50 rounded-lg animate-pulse" />
    </div>
  );
}
