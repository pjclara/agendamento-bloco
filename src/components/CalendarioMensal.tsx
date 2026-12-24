'use client';

import { CalendarDays, Check, ExternalLink, FileText, Stethoscope, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/cn';
import { abrirPdfDia } from '@/lib/pdfDia';
import { somarDias } from '@/lib/util';
import CancelarMarcacao from './CancelarMarcacao';
import NotasMarcacao from './NotasMarcacao';
import ConfirmarMarcacao from './ConfirmarMarcacao';
import EditarProposta, { type DadosProposta } from './EditarProposta';

const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const ESTADO: Record<string, string> = {
  aberta: 'border-primary/30 bg-accent text-accent-foreground',
  libertada: 'border-border bg-muted text-muted-foreground',
  fechada: 'border-border bg-muted text-muted-foreground',
};

export type SessaoDia = {
  id: number;
  data: string;
  inicio: string;
  fim: string;
  estado: string;
  cirurgiao: string;
  doentes: number;
  duracaoSessaoMin: number;
  duracaoUsadaMin: number;
  lista: { id: number; doente: string; processo: string; intervencao: string; estado: string; duracaoMin: number; notas: string | null; proposta: DadosProposta | null }[];
};

const extenso = (data: string) => new Date(data + 'T12:00:00').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Calendário do mês: clicar num dia (ou numa sessão) abre a lista de doentes desse dia. */
export default function CalendarioMensal({
  sessoes,
  mes,
  inicioGrelha,
  semanas,
  hoje,
  blocoId,
  podeDecidir,
  soMapaMensal = false,
  equipa,
  prioridades,
  opcoes,
}: {
  sessoes: SessaoDia[];
  mes: string;
  inicioGrelha: string;
  semanas: number;
  hoje: string;
  blocoId: number;
  /** secretariado, coordenação ou admin: podem confirmar e cancelar */
  podeDecidir: boolean;
  /** secretariado: sem acesso à página Sessões */
  soMapaMensal?: boolean;
  equipa: { id: number; nome: string }[];
  prioridades: { id: number; nome: string }[];
  opcoes: { patologias: string[]; intervencoes: string[]; origens: string[] };
}) {
  const [dia, setDia] = useState<string | null>(null);
  const [confirmarDe, setConfirmarDe] = useState<{ id: number; doente: string } | null>(null);
  const [cancelarDe, setCancelarDe] = useState<{ id: number; doente: string } | null>(null);
  const doMes = sessoes.filter((s) => s.data.startsWith(mes));
  const diasComSessoes = [...new Set(doMes.map((s) => s.data))];
  const doDia = dia ? sessoes.filter((s) => s.data === dia) : [];
  const ligacao = (data: string) => `/mapa?bloco=${blocoId}&de=${data}&ate=${data}`;

  const chip = (s: SessaoDia) => (
    <button
      key={s.id}
      type="button"
      onClick={() => setDia(s.data)}
      className={cn('block w-full rounded-md border px-1.5 py-1 text-left leading-tight transition-colors hover:brightness-95', ESTADO[s.estado] ?? ESTADO.aberta)}
    >
      <div className="font-medium tabular-nums">
        {s.inicio}–{s.fim}
      </div>
      <div className="truncate opacity-80">{s.cirurgiao}</div>
      <div className="tabular-nums opacity-80">
        {s.doentes} {s.doentes === 1 ? 'doente' : 'doentes'} · {s.duracaoUsadaMin}/{s.duracaoSessaoMin} min
      </div>
    </button>
  );

  return (
    <>
      {/* Ecrãs largos: calendário */}
      <Card className="hidden overflow-hidden md:block">
        <div className="grid grid-cols-7 border-b bg-muted/60 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {DIAS.map((d) => (
            <div key={d} className="px-2 py-2">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 text-xs">
          {Array.from({ length: semanas * 7 }, (_, i) => {
            const data = somarDias(inicioGrelha, i);
            const noMes = data.startsWith(mes);
            const sessoesDoDia = sessoes.filter((s) => s.data === data);

            return (
              <div key={data} className={cn('min-h-28 space-y-1 border-b border-r p-1.5 [&:nth-child(7n)]:border-r-0', !noMes && 'bg-muted/40')}>
                <button
                  type="button"
                  onClick={() => setDia(data)}
                  aria-label={`Ver doentes de ${data}`}
                  className={cn(
                    'inline-grid size-6 place-items-center rounded-full text-xs tabular-nums hover:bg-muted',
                    data === hoje ? 'bg-primary font-semibold text-primary-foreground hover:bg-primary' : noMes ? 'font-medium' : 'text-muted-foreground',
                  )}
                >
                  {Number(data.slice(8))}
                </button>
                {sessoesDoDia.map(chip)}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Telemóvel: agenda por dia */}
      <div className="space-y-3 md:hidden">
        {diasComSessoes.length === 0 ? (
          <EmptyState icon={CalendarDays} titulo="Sem sessões neste mês" descricao="Mude de mês ou gere sessões a partir dos horários." />
        ) : (
          diasComSessoes.map((data) => (
            <Card key={data} className="overflow-hidden">
              <button type="button" onClick={() => setDia(data)} className="flex w-full items-center justify-between border-b bg-muted/60 px-3 py-2 text-left text-sm font-medium first-letter:uppercase">
                {new Date(data + 'T12:00:00').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' })}
                {data === hoje && <Badge>hoje</Badge>}
              </button>
              <div className="space-y-2 p-2 text-xs">
                {doMes
                  .filter((s) => s.data === data)
                  .map((s) => (
                    <div key={s.id}>{chip(s)}</div>
                  ))}
              </div>
            </Card>
          ))
        )}
      </div>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded border border-primary/30 bg-accent" /> Sessão aberta
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded border bg-muted" /> Libertada ou fechada
        </span>
        <span className="flex items-center gap-1.5">
          <Stethoscope className="size-3" /> Clique num dia ou sessão para ver os doentes.
        </span>
      </p>

      <Dialog open={!!dia} onOpenChange={(a) => !a && setDia(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="first-letter:uppercase">{dia && extenso(dia)}</DialogTitle>
            <DialogDescription>
              {doDia.length === 0 ? 'Sem sessões neste dia.' : `${doDia.length} ${doDia.length === 1 ? 'sessão' : 'sessões'} · ${doDia.reduce((t, s) => t + s.doentes, 0)} doentes marcados`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 p-5 pt-2">
            {doDia.map((s) => (
              <section key={s.id} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium tabular-nums">
                    {s.inicio}–{s.fim} · {s.cirurgiao}
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {s.duracaoUsadaMin}/{s.duracaoSessaoMin} min
                  </span>
                </div>
                {s.lista.length === 0 ? (
                  <p className="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">Sem doentes marcados.</p>
                ) : (
                  <ol className="divide-y rounded-md border">
                    {s.lista.map((d, i) => (
                      <li key={i} className="flex items-start gap-3 px-3 py-2 text-sm">
                        <span className="mt-0.5 w-5 shrink-0 text-xs tabular-nums text-muted-foreground">{i + 1}.</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-medium">{d.doente}</span>
                            {d.estado === 'operado' && <Badge variant="outline">operado</Badge>}
                            {d.estado === 'confirmado' && <Badge variant="success">confirmado</Badge>}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Proc. {d.processo} · {d.intervencao} · {d.duracaoMin} min
                          </div>
                          {podeDecidir ? <NotasMarcacao key={`${d.id}-${d.notas ?? ''}`} id={d.id} notas={d.notas} /> : d.notas && <p className="mt-1 whitespace-pre-line text-xs">{d.notas}</p>}
                        </div>
                        {(podeDecidir || d.proposta) && d.estado !== 'operado' && (
                          <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:flex-wrap sm:justify-end">
                            {d.proposta && <EditarProposta comTexto p={d.proposta} equipa={equipa} origens={opcoes.origens} prioridades={prioridades} opcoes={opcoes} />}
                            {podeDecidir && d.estado === 'marcado' && (
                              <Button variant="outline" size="sm" onClick={() => setConfirmarDe({ id: d.id, doente: d.doente })}>
                                <Check />
                                Confirmar
                              </Button>
                            )}
                            {podeDecidir && (
                              <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setCancelarDe({ id: d.id, doente: d.doente })}>
                                <X />
                                Cancelar
                              </Button>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            ))}

            {dia && doDia.length > 0 && (
              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button variant="outline" size="sm" onClick={() => abrirPdfDia(dia, doDia)}>
                  <FileText />
                  PDF do dia
                </Button>
                {!soMapaMensal && (
                <Link href={ligacao(dia)} className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
                  Abrir em Sessões para gerir
                  <ExternalLink className="size-3.5" />
                </Link>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmarMarcacao alvo={confirmarDe} hoje={hoje} aoFechar={() => setConfirmarDe(null)} />
      <CancelarMarcacao alvo={cancelarDe} aoFechar={() => setCancelarDe(null)} />
    </>
  );
}
