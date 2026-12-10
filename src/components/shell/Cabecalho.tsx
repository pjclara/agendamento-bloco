'use client';

import { Bell, Check, ChevronDown, ChevronRight, LogOut, Menu, Search, UserRound } from 'lucide-react';
import Link from 'next/link';
import { avisoLido, sair } from '@/app/actions';
import { mostrarResultado } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { MIGALHAS } from './navegacao';
import ThemeToggle from './ThemeToggle';

export type BlocoNav = { id: number; nome: string; perfil: string };
export type AvisoNav = { id: number; doente: string; processo: string; intervencao: string; dataSessao: string; motivo: string };

/** Cada bloco tem a sua cor, para não se confundir em que bloco se está a trabalhar. */
function estiloBloco(nome: string) {
  return /sanfil/i.test(nome)
    ? { cabecalho: 'bg-sky-100/90 dark:bg-sky-950/70 border-b-2 border-b-sky-500', etiqueta: 'bg-sky-600 text-white' }
    : { cabecalho: 'bg-amber-100/90 dark:bg-amber-950/70 border-b-2 border-b-amber-500', etiqueta: 'bg-amber-600 text-white' };
}

export default function Cabecalho({
  caminho,
  bloco,
  blocos,
  avisos,
  user,
  aoAbrirMenu,
}: {
  caminho: string;
  bloco: BlocoNav | undefined;
  blocos: BlocoNav[];
  avisos: AvisoNav[];
  user: { nome: string; email: string };
  aoAbrirMenu: () => void;
}) {
  const cor = bloco ? estiloBloco(bloco.nome) : null;
  const migalhas = MIGALHAS[caminho] ?? [];
  const iniciais = user.nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <header className={`sticky top-0 z-30 flex h-14 items-center gap-3 border-b px-4 backdrop-blur ${cor?.cabecalho ?? 'bg-card/80'}`}>
      <Button variant="ghost" size="icon" className="md:hidden" aria-label="Abrir menu" onClick={aoAbrirMenu}>
        <Menu />
      </Button>

      <nav aria-label="Localização" className="hidden min-w-0 items-center gap-1 text-sm sm:flex">
        {bloco && <span className={`truncate rounded-md px-2.5 py-1 text-sm font-bold ${cor?.etiqueta}`}>{bloco.nome}</span>}
        {migalhas.map((m, i) => (
          <span key={m} className="flex items-center gap-1">
            {(bloco || i > 0) && <ChevronRight className="size-3.5 text-muted-foreground" />}
            <span className={i === migalhas.length - 1 ? 'truncate font-medium' : 'truncate text-muted-foreground'}>{m}</span>
          </span>
        ))}
      </nav>

      <div className="flex-1" />

      {bloco && (
        <form action="/lista" role="search" className="relative hidden w-full max-w-xs lg:block">
          <input type="hidden" name="bloco" value={bloco.id} />
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input name="q" type="search" placeholder="Pesquisar doente, processo, intervenção…" aria-label="Pesquisa global" className="pl-8" />
        </form>
      )}

      {blocos.length > 1 && bloco && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className={`font-bold ${cor?.etiqueta}`}>
              {bloco.nome}
              <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Bloco</DropdownMenuLabel>
            {blocos.map((b) => (
              <DropdownMenuItem key={b.id} asChild>
                <Link href={`${caminho}?bloco=${b.id}`}>
                  {b.id === bloco.id ? <Check /> : <span className="size-4" />}
                  <span className={`size-2.5 rounded-full ${estiloBloco(b.nome).etiqueta}`} />
                  {b.nome}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative" aria-label={`Notificações (${avisos.length})`}>
            <Bell />
            {avisos.length > 0 && (
              <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-white">
                {avisos.length}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuLabel>Notificações</DropdownMenuLabel>
          {avisos.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted-foreground">Sem avisos novos.</p>}
          {avisos.map((a) => (
            <div key={a.id} className="space-y-1 border-t px-2 py-2 text-xs">
              <p className="text-sm font-medium">Marcação cancelada: {a.doente}</p>
              <p className="text-muted-foreground">
                Proc. {a.processo} · {a.intervencao}
              </p>
              <p className="text-muted-foreground">
                Sessão de {a.dataSessao} · {a.motivo}
              </p>
              <DropdownMenuItem
                className="w-fit px-0 text-primary hover:underline"
                onSelect={async (e) => {
                  e.preventDefault();
                  mostrarResultado(await avisoLido(a.id));
                }}
              >
                Marcar como lido
              </DropdownMenuItem>
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ThemeToggle />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label="Menu do utilizador" className="grid size-9 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
            {iniciais || <UserRound className="size-4" />}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <div className="px-2 py-1.5">
            <p className="text-sm font-medium">{user.nome}</p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/conta">
              <UserRound />A minha conta
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => sair()}>
            <LogOut />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
