import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Card } from './card';

/** Indicador (KPI): rótulo, valor grande e nota opcional. */
export function StatCard({
  rotulo,
  valor,
  nota,
  icone: Icone,
  tom = 'default',
}: {
  rotulo: string;
  valor: string | number;
  nota?: string;
  icone: LucideIcon;
  tom?: 'default' | 'destructive' | 'warning';
}) {
  return (
    <Card className="flex items-start justify-between gap-3 p-4">
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">{rotulo}</p>
        <p className="text-2xl font-semibold tabular-nums tracking-tight">{valor}</p>
        {nota && <p className="text-xs text-muted-foreground">{nota}</p>}
      </div>
      <span
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-lg',
          tom === 'destructive' && 'bg-red-100 text-red-700',
          tom === 'warning' && 'bg-amber-100 text-amber-800',
          tom === 'default' && 'bg-accent text-accent-foreground',
        )}
      >
        <Icone className="size-4" />
      </span>
    </Card>
  );
}
