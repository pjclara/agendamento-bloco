import * as React from 'react';
import { cn } from '@/lib/cn';

/** Select nativo com o estilo do sistema (acessível e leve). */
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...p }, ref) => (
  <select
    ref={ref}
    className={cn('h-9 rounded-md border border-input bg-card px-3 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-50', className)}
    {...p}
  />
));
Select.displayName = 'Select';
