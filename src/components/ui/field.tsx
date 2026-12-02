import { cn } from '@/lib/cn';

/** Campo de formulário: rótulo por cima, controlo por baixo e dica opcional. */
export function Field({ rotulo, dica, className, children }: { rotulo: string; dica?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn('block space-y-1.5 text-sm font-medium', className)}>
      {rotulo}
      {children}
      {dica && <span className="block text-xs font-normal text-muted-foreground">{dica}</span>}
    </label>
  );
}
