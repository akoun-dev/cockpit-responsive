import { cn } from '@/lib/utils';

interface SkeletonKpiProps {
  variant: 'card' | 'gauge' | 'chart';
}

export function SkeletonKpi({ variant }: SkeletonKpiProps) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl border bg-card',
        variant === 'card' && 'h-32 p-4',
        variant === 'gauge' && 'h-48 p-4',
        variant === 'chart' && 'h-64 p-4'
      )}
    >
      <div className="mb-3 h-3 w-2/3 rounded bg-muted" />
      <div className="h-6 w-1/3 rounded bg-muted" />
      {variant !== 'card' && (
        <div className="mt-4 h-24 w-full rounded bg-muted" />
      )}
    </div>
  );
}
