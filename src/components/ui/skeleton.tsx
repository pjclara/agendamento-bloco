import { cn } from '@/lib/cn';

/** Marcador de posição enquanto os dados carregam. */
export const Skeleton = ({ className }: { className?: string }) => <div className={cn('animate-pulse rounded-md bg-muted', className)} />;
