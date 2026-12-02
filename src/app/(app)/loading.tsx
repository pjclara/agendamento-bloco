import { Skeleton } from '@/components/ui/skeleton';

/** Esqueleto mostrado enquanto qualquer página da app carrega. */
export default function Loading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="A carregar">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
