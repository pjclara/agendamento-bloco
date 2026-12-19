'use client';

import { X } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import Cabecalho, { type AvisoNav, type BlocoNav } from './Cabecalho';
import Sidebar from './Sidebar';

/** Estrutura global: barra lateral recolhível, cabeçalho e área de conteúdo. */
export default function AppShell({
  user,
  admin,
  blocos,
  avisos,
  children,
}: {
  user: { nome: string; email: string };
  admin: boolean;
  blocos: BlocoNav[];
  avisos: AvisoNav[];
  children: React.ReactNode;
}) {
  const caminho = usePathname();
  const params = useSearchParams();
  const [colapsada, setColapsada] = useState(false);
  const [aberto, setAberto] = useState(false);

  const bloco = blocos.find((b) => String(b.id) === params.get('bloco')) ?? blocos[0];
  const consulta = bloco ? `?bloco=${bloco.id}` : '';
  const secretariado = bloco?.perfil === 'secretariado';
  const gere = !!bloco && ['coordenacao', 'admin'].includes(bloco.perfil);

  useEffect(() => {
    try {
      setColapsada(localStorage.getItem('menu') === 'recolhido');
    } catch {
      // sem armazenamento
    }
  }, []);

  useEffect(() => {
    setAberto(false);
  }, [caminho]);

  const alternar = () => {
    setColapsada((c) => {
      try {
        localStorage.setItem('menu', c ? 'aberto' : 'recolhido');
      } catch {
        // sem armazenamento
      }

      return !c;
    });
  };

  const props = { caminho, consulta, gere, secretariado, admin, temBloco: blocos.length > 0 };

  return (
    <div className="min-h-screen bg-background text-foreground" data-bloco={bloco ? (/sanfil/i.test(bloco.nome) ? 'sanfil' : 'coimbra') : undefined}>
      <a href="#conteudo" className="sr-only z-[60] rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Saltar para o conteúdo
      </a>
      <aside className={cn('fixed inset-y-0 left-0 z-40 hidden border-r transition-[width] duration-200 md:block', colapsada ? 'w-16' : 'w-64')}>
        <Sidebar {...props} colapsada={colapsada} aoAlternar={alternar} />
      </aside>

      {aberto && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAberto(false)} />
          <aside className="animar-entrada absolute inset-y-0 left-0 w-72 border-r shadow-xl">
            <button type="button" aria-label="Fechar menu" className="absolute right-2 top-3 rounded-md p-1 text-muted-foreground hover:bg-muted" onClick={() => setAberto(false)}>
              <X className="size-4" />
            </button>
            <Sidebar {...props} colapsada={false} blocoId={bloco?.id} aoNavegar={() => setAberto(false)} />
          </aside>
        </div>
      )}

      <div className={cn('transition-[padding] duration-200', colapsada ? 'md:pl-16' : 'md:pl-64')}>
        <Cabecalho caminho={caminho} bloco={bloco} blocos={blocos} avisos={avisos} user={user} aoAbrirMenu={() => setAberto(true)} />
        <main id="conteudo" tabIndex={-1} className="mx-auto outline-none max-w-7xl space-y-4 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
