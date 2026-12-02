'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';

const ouvir = (f: () => void) => {
  const o = new MutationObserver(f);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  return () => o.disconnect();
};

/** Alterna entre claro e escuro e guarda a escolha no navegador. */
export default function ThemeToggle() {
  const escuro = useSyncExternalStore(
    ouvir,
    () => document.documentElement.classList.contains('dark'),
    () => false,
  );

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={escuro ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
      onClick={() => {
        const novo = !escuro;
        document.documentElement.classList.toggle('dark', novo);

        try {
          localStorage.setItem('tema', novo ? 'escuro' : 'claro');
        } catch {
          // sem armazenamento: só vale nesta sessão
        }
      }}
    >
      {escuro ? <Sun /> : <Moon />}
    </Button>
  );
}
