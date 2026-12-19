'use client';

import { CalendarHeart, ChevronsLeft, ChevronsRight, Search } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { GRUPOS } from './navegacao';

export default function Sidebar({
  caminho,
  consulta,
  gere,
  secretariado,
  admin,
  temBloco,
  colapsada,
  aoAlternar,
  aoNavegar,
  blocoId,
}: {
  caminho: string;
  consulta: string;
  gere: boolean;
  secretariado: boolean;
  admin: boolean;
  temBloco: boolean;
  colapsada: boolean;
  aoAlternar?: () => void;
  aoNavegar?: () => void;
  /** no menu de telemóvel mostra a pesquisa global (o cabeçalho esconde-a) */
  blocoId?: number;
}) {
  return (
    <div className="flex h-full flex-col bg-[var(--lateral,var(--card))]">
      <div className={cn('flex h-14 items-center gap-2 border-b px-4', colapsada && 'justify-center px-0')}>
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
          <CalendarHeart className="size-4" />
        </span>
        {!colapsada && <span className="truncate font-semibold tracking-tight">Agendamento dos blocos</span>}
      </div>

      {aoNavegar && blocoId && (
        <form action="/lista" role="search" className="relative border-b p-3">
          <input type="hidden" name="bloco" value={blocoId} />
          <Search className="pointer-events-none absolute left-5 top-5.5 size-4 text-muted-foreground" />
          <input
            name="q"
            type="search"
            aria-label="Pesquisa global"
            placeholder="Pesquisar doente, processo…"
            className="h-9 w-full rounded-md border border-input bg-card pl-8 pr-3 text-sm"
          />
        </form>
      )}

      <nav aria-label="Navegação principal" className="flex-1 space-y-5 overflow-y-auto p-3">
        {GRUPOS.map((g) => {
          const itens = g.itens.filter((i) => (i.admin ? admin : true) && (i.gere ? gere : true) && !(i.semSecretariado && secretariado) && (temBloco || i.semBloco));

          if (itens.length === 0) {
            return null;
          }

          return (
            <div key={g.titulo} className="space-y-1">
              {!colapsada && <p className="px-2 pb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{g.titulo}</p>}
              {itens.map((i) => {
                const ativo = caminho === i.href;
                const Icone = i.icone;

                return (
                  <Link
                    key={i.href}
                    href={`${i.href}${i.semBloco ? '' : consulta}`}
                    onClick={aoNavegar}
                    title={colapsada ? i.rotulo : undefined}
                    aria-label={colapsada ? i.rotulo : undefined}
                    aria-current={ativo ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors',
                      colapsada && 'justify-center px-0',
                      ativo ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Icone className="size-4 shrink-0" />
                    {!colapsada && <span className="truncate">{i.rotulo}</span>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {aoAlternar && (
        <div className="hidden border-t p-3 md:block">
          <button
            type="button"
            onClick={aoAlternar}
            aria-label={colapsada ? 'Expandir menu' : 'Recolher menu'}
            className={cn('flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted', colapsada && 'justify-center px-0')}
          >
            {colapsada ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
            {!colapsada && 'Recolher'}
          </button>
        </div>
      )}
    </div>
  );
}
