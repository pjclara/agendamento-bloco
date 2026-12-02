import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Estado vazio com ícone, título e (opcional) ação. */
export function EmptyState({
  icon: Icon,
  titulo,
  descricao,
  children,
  className,
}: {
  icon: LucideIcon;
  titulo: string;
  descricao?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-12 text-center', className)}>
      <span className="grid size-10 place-items-center rounded-full bg-accent text-accent-foreground">
        <Icon className="size-5" />
      </span>
      <p className="font-medium">{titulo}</p>
      {descricao && <p className="max-w-sm text-sm text-muted-foreground">{descricao}</p>}
      {children}
    </div>
  );
}
