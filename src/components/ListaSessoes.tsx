'use client';

import { ArrowRightLeft, CalendarX, Users, ChevronDown, ChevronUp, GripVertical, ClipboardCheck, StickyNote, Check, Clock, LoaderCircle, MoreHorizontal, Pencil, Stethoscope, Syringe, Undo2, TriangleAlert, UserRound, UserRoundCheck, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  apagarSessao,
  cancelarMarcacao,
  desconfirmarMarcacao,
  desfazerCirurgia,
  estadoSessao,
  marcar,
  moverMarcacao,
  reordenarSessao,
  reporMarcacao,
  sessoesDoDia,
  retirarMarcacao,
  type Resultado,
} from '@/app/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmarDialogo, type PedidoConfirmacao } from '@/components/ui/confirm-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/cn';
import ConfirmarMarcacao, { descreveConfirmacao } from './ConfirmarMarcacao';
import { corCirurgiao } from '@/lib/cor';
import type { DiaPassado, SessaoMapa } from '@/lib/consultas';
import EditarEquipaMarcacao, { type AlvoEquipa } from './EditarEquipaMarcacao';
import EditarProposta from './EditarProposta';
import EditarSessao from './EditarSessao';
import type { SessaoAberta } from './FormProposta';
import NovaPropostaModal from './NovaPropostaModal';
import RegistarCirurgia from './RegistarCirurgia';
import { mostrarResultado } from './Toast';

type Lista = { id: number; doente: string; processo: string; intervencao: string; duracaoEstimadaMin: number | null; cirurgiaoId: number; ajudanteId: number | null }[];

const ESTADO_SESSAO: Record<string, { rotulo: string; variante: 'success' | 'muted' }> = {
  aberta: { rotulo: 'Aberta', variante: 'success' },
  libertada: { rotulo: 'Libertada', variante: 'muted' },
  fechada: { rotulo: 'Fechada', variante: 'muted' },
};

export default function ListaSessoes({
  sessoes: sessoesBase,
  diasPassados,
  emLista,
  perfil,
  blocoId,
  meuId,
  sessoesAbertas,
  propostaInicial,
  hoje,
  equipa,
  anestesistas,
  origens,
  prioridades,
  opcoes,
}: {
  sessoes: SessaoMapa[];
  /** dias já passados com sessões: separadores carregados quando se clica */
  diasPassados: DiaPassado[];
  emLista: Lista;
  perfil: string;
  blocoId: number;
  /** utilizador com sessão iniciada */
  meuId: number;
  sessoesAbertas: SessaoAberta[];
  propostaInicial: number | null;
  hoje: string;
  equipa: { id: number; nome: string }[];
  anestesistas: { id: number; nome: string }[];
  origens: string[];
  prioridades: { id: number; nome: string }[];
  opcoes: { patologias: string[]; intervencoes: string[]; origens: string[] };
}) {
  const [aEnviar, iniciar] = useTransition();
  // Dias passados carregados sob pedido (um a um).
  const [carregados, setCarregados] = useState<Record<string, SessaoMapa[]>>({});
  const [aCarregar, setACarregar] = useState<string | null>(null);
  const sessoes = useMemo(() => [...sessoesBase, ...Object.values(carregados).flat()].sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio)), [sessoesBase, carregados]);
  const [proposta, setProposta] = useState<number | null>(propostaInicial);
  const [pedido, setPedido] = useState<PedidoConfirmacao | null>(null);
  const [confirmarDe, setConfirmarDe] = useState<{ id: number; doente: string } | null>(null);
  const [aEditar, setAEditar] = useState<SessaoMapa | null>(null);
  const [equipaDe, setEquipaDe] = useState<AlvoEquipa | null>(null);
  const [operarDe, setOperarDe] = useState<AlvoEquipa | null>(null);
  // equipa própria do doente a marcar (vazio = a da sessão)
  // por omissão, a equipa deste doente é a da proposta (o cirurgião e o ajudante já escolhidos no registo)
  const [cirDoente, setCirDoente] = useState('');
  const [ajuDoente, setAjuDoente] = useState('');
  const gere = perfil === 'coordenacao' || perfil === 'admin';
  const decide = gere || perfil === 'secretariado';
  const marca = gere || perfil === 'cirurgiao';

  const correr = (fn: () => Promise<Resultado>) =>
    iniciar(async () => {
      mostrarResultado(await fn());
    });

  // Ordem do dia: reorganizada localmente (arrastar ou setas) e confirmada no servidor.
  const [ordem, setOrdem] = useState<Record<number, number[]>>({});
  const [arrasto, setArrasto] = useState<{ sessao: number; id: number } | null>(null);
  useEffect(() => setOrdem({}), [sessoes]);
  const podeReordenar = (s: SessaoMapa) => decide || (perfil === 'cirurgiao' && s.cirurgiaoId === meuId);

  const ordenadas = (s: SessaoMapa) => {
    const o = ordem[s.id];

    return o ? [...s.agendamentos].sort((a, b) => o.indexOf(a.id) - o.indexOf(b.id)) : s.agendamentos;
  };

  const reordenar = (s: SessaoMapa, ids: number[]) => {
    setOrdem((x) => ({ ...x, [s.id]: ids }));
    iniciar(async () => {
      const r = await reordenarSessao(s.id, ids);
      mostrarResultado(r);

      if (r?.erro) setOrdem((x) => ({ ...x, [s.id]: s.agendamentos.map((a) => a.id) }));
    });
  };

  const mover = (s: SessaoMapa, id: number, para: number) => {
    const ids = ordenadas(s).map((a) => a.id);
    const de = ids.indexOf(id);

    if (para < 0 || para >= ids.length || de === para) return;

    ids.splice(para, 0, ...ids.splice(de, 1));
    reordenar(s, ids);
  };

  const escolhida = emLista.find((p) => p.id === proposta) ?? null;
  const idEscolhida = escolhida?.id;
  const equipaEscolhida = escolhida ? { c: String(escolhida.cirurgiaoId), a: escolhida.ajudanteId ? String(escolhida.ajudanteId) : '' } : { c: '', a: '' };

  useEffect(() => {
    setCirDoente(equipaEscolhida.c);
    setAjuDoente(equipaEscolhida.a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idEscolhida]);
  const diasBase = [...new Set(sessoesBase.map((s) => s.data))];
  const passadosPorCarregar = diasPassados.filter((d) => !diasBase.includes(d.data));
  // Separadores: os dias passados (carregados ao clicar) e os dias já carregados.
  const dias = [...new Set([...passadosPorCarregar.map((d) => d.data), ...diasBase])].sort();
  const resumo = (dia: string) => passadosPorCarregar.find((d) => d.data === dia);

  // Separador por omissão: o dia de hoje ou, não havendo sessões hoje, o próximo dia com sessões.
  const porOmissao = diasBase.find((d) => d >= hoje) ?? diasBase.at(-1) ?? dias.at(-1) ?? null;
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const diaAtivo = escolhido && dias.includes(escolhido) ? escolhido : porOmissao;
  const carregarDia = async (dia: string) => {
    setACarregar(dia);
    const r = await sessoesDoDia(blocoId, dia);
    setACarregar(null);

    if ('erro' in r) {
      mostrarResultado({ erro: r.erro });
    } else {
      setCarregados((c) => ({ ...c, [dia]: r.sessoes }));
    }
  };

  const escolherDia = (dia: string) => {
    setEscolhido(dia);

    if (resumo(dia) && !carregados[dia]) {
      void carregarDia(dia);
    }
  };

  // Depois de uma alteração a página recarrega: refresca os dias passados que estavam abertos.
  const diasCarregados = Object.keys(carregados).join(',');
  useEffect(() => {
    diasCarregados.split(',').filter(Boolean).forEach((d) => void carregarDia(d));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessoesBase]);

  // Mantém o separador ativo à vista.
  const barra = useRef<HTMLDivElement>(null);
  useEffect(() => {
    barra.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [diaAtivo]);

  const rotuloDia = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T12:00:00').toLocaleDateString('pt-PT', o);

  return (
    <div className="space-y-4">
      {marca && (
        <Card className={cn('flex flex-wrap items-center gap-3 p-3 transition-colors', escolhida && 'border-primary/50 bg-accent/40')}>
          <span className="flex items-center gap-2 text-sm font-medium">
            <UserRoundCheck className="size-4 text-primary" />
            Doente a agendar
          </span>
          <Select
            aria-label="Doente a agendar"
            value={proposta ?? ''}
            onChange={(e) => setProposta(e.target.value ? Number(e.target.value) : null)}
            className="min-w-64 max-w-full"
          >
            <option value="">— escolher da lista de espera —</option>
            {emLista.map((p) => (
              <option key={p.id} value={p.id}>
                {p.doente} · {p.intervencao}
              </option>
            ))}
          </Select>
          {escolhida && (
            <>
              <Select aria-label="Cirurgião deste doente" value={cirDoente} onChange={(e) => setCirDoente(e.target.value)} className="w-48" title="Cirurgião deste doente">
                <option value="">Cirurgião: o da sessão</option>
                {equipa.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </Select>
              <Select aria-label="Ajudante deste doente" value={ajuDoente} onChange={(e) => setAjuDoente(e.target.value)} className="w-48" title="Ajudante deste doente">
                <option value="">Ajudante: o da sessão</option>
                {equipa.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </Select>
            </>
          )}
          <NovaPropostaModal blocoId={blocoId} equipa={equipa} meuId={meuId} sessoes={sessoesAbertas} origens={origens} prioridades={prioridades} opcoes={opcoes} aoCriar={(id) => setProposta(id)} />
          {escolhida ? (
            <span className="text-sm text-muted-foreground">
              Duração estimada: {escolhida.duracaoEstimadaMin ?? 60} min — escolha o dia e carregue em “Marcar aqui”.
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">Escolha um doente para ver os botões “Marcar aqui”.</span>
          )}
        </Card>
      )}

      {sessoes.length === 0 && passadosPorCarregar.length === 0 ? (
        <EmptyState icon={CalendarX} titulo="Sem sessões neste período" descricao="Altere o intervalo no filtro, gere sessões a partir dos horários ou crie uma sessão avulsa." />
      ) : (
        <>
          <div ref={barra} role="tablist" aria-label="Dias com sessões" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b">
            {dias.map((dia) => {
              const ativo = dia === diaAtivo;
              const porCarregar = resumo(dia);
              const passado = dia < hoje;
              const contagens = porCarregar && !carregados[dia] ? [porCarregar.doentes] : sessoes.filter((s) => s.data === dia).map((s) => s.agendamentos.length);
              const total = contagens.reduce((t, n) => t + n, 0);

              return (
                <button
                  key={dia}
                  role="tab"
                  aria-selected={ativo}
                  onClick={() => escolherDia(dia)}
                  className={cn(
                    '-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition-colors',
                    ativo ? 'border-primary font-medium text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
                    passado && !ativo && 'opacity-70',
                  )}
                >
                  {rotuloDia(dia, { weekday: 'short', day: 'numeric', month: 'short' })}
                  {aCarregar === dia && <LoaderCircle className="size-3.5 animate-spin" />}
                  {dia === hoje && <Badge>hoje</Badge>}
                  <Badge
                    variant={total > 0 ? 'default' : 'muted'}
                    title={`${total} ${total === 1 ? 'doente agendado' : 'doentes agendados'}${contagens.length > 1 ? ` (${contagens.join(' + ')} por sessão)` : ''}`}
                  >
                    {contagens.join(' + ')}
                  </Badge>
                </button>
              );
            })}
          </div>

          {diaAtivo && resumo(diaAtivo) && !carregados[diaAtivo] && (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground" role="status">
              <LoaderCircle className="size-4 animate-spin" />
              A carregar as sessões de {rotuloDia(diaAtivo, { day: 'numeric', month: 'long' })}…
            </div>
          )}

          {dias
            .filter((dia) => dia === diaAtivo && !(resumo(dia) && !carregados[dia]))
            .map((dia) => (
              <section key={dia} role="tabpanel" className="animar-fade space-y-3">
                <h2 className="text-sm font-medium text-muted-foreground first-letter:uppercase">{rotuloDia(dia, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>

                {(() => {
                  const cirurgioes = new Map<number, string>();

                  sessoes
                    .filter((x) => x.data === dia)
                    .forEach((x) => x.agendamentos.forEach((a) => cirurgioes.set(a.corId, a.cirurgiao)));

                  return cirurgioes.size > 1 ? (
                    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Cores por cirurgião">
                      {[...cirurgioes].map(([id, nome]) => (
                        <li key={id} className="flex items-center gap-1.5">
                          <span className="size-2.5 rounded-full" style={{ backgroundColor: corCirurgiao(id).forte }} />
                          {nome}
                        </li>
                      ))}
                    </ul>
                  ) : null;
                })()}

                {sessoes
                  .filter((s) => s.data === dia)
                  .map((s) => {
                    const pct = Math.min(100, Math.round((s.duracaoUsadaMin / Math.max(1, s.duracaoSessaoMin)) * 100));
                    const estado = ESTADO_SESSAO[s.estado] ?? ESTADO_SESSAO.aberta;

                    return (
                      <Card key={s.id} className="overflow-hidden">
                        <header className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
                          <div className="min-w-0 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="flex items-center gap-1.5 text-base font-semibold tabular-nums">
                                <Clock className="size-4 text-muted-foreground" />
                                {s.inicio}–{s.fim}
                              </span>
                              <Badge variant={estado.variante}>{estado.rotulo}</Badge>
                              <Badge variant="default">
                                {s.agendamentos.length} {s.agendamentos.length === 1 ? 'doente' : 'doentes'}
                              </Badge>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1.5">
                                <Stethoscope className="size-3.5" />
                                {s.cirurgiao}
                              </span>
                              {s.ajudante && (
                                <span className="flex items-center gap-1.5" title="Ajudante">
                                  <UserRound className="size-3.5" />
                                  {s.ajudante}
                                </span>
                              )}
                              {s.anestesista && (
                                <span className="flex items-center gap-1.5" title="Anestesista">
                                  <Syringe className="size-3.5" />
                                  {s.anestesista}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2" title={`${s.duracaoUsadaMin} de ${s.duracaoSessaoMin} minutos marcados`}>
                              <div className="h-1.5 w-40 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Tempo ocupado">
                                <div className={cn('h-full rounded-full', pct >= 100 ? 'bg-destructive' : 'bg-primary')} style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-xs tabular-nums text-muted-foreground">
                                {s.duracaoUsadaMin}/{s.duracaoSessaoMin} min
                              </span>
                            </div>

                            {s.conflitos.length > 0 && (
                              <p className="flex items-center gap-1.5 text-xs text-destructive">
                                <TriangleAlert className="size-3.5" />
                                Conflito de equipa: {s.conflitos.join('; ')}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            {marca && s.estado === 'aberta' && proposta && (
                              <Button size="sm" disabled={aEnviar} onClick={() =>
                                  correr(async () => {
                                    const r = await marcar(s.id, proposta, escolhida?.duracaoEstimadaMin ?? 60, cirDoente ? Number(cirDoente) : null, ajuDoente ? Number(ajuDoente) : null);

                                    return r;
                                  })
                                }>
                                Marcar aqui
                              </Button>
                            )}

                            {gere && (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" aria-label="Ações da sessão">
                                    <MoreHorizontal />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onSelect={() => setAEditar(s)}>
                                    <Pencil />
                                    Editar sessão
                                  </DropdownMenuItem>
                                  {s.estado !== 'libertada' && (
                                    <DropdownMenuItem onSelect={() => correr(() => estadoSessao(s.id, 'libertada'))}>Libertar sessão</DropdownMenuItem>
                                  )}
                                  {s.estado !== 'aberta' && <DropdownMenuItem onSelect={() => correr(() => estadoSessao(s.id, 'aberta'))}>Reabrir sessão</DropdownMenuItem>}
                                  {!s.modeloSessaoId && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        className="text-destructive"
                                        onSelect={() =>
                                          setPedido({
                                            titulo: 'Apagar sessão',
                                            descricao: `Apagar a sessão de ${s.data} (${s.inicio}–${s.fim})? Não se desfaz.`,
                                            rotulo: 'Apagar',
                                            destrutivo: true,
                                            acao: () => apagarSessao(s.id),
                                          })
                                        }
                                      >
                                        Apagar sessão
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
                        </header>

                        <ul className="divide-y">
                          {s.agendamentos.length === 0 && <li className="px-4 py-4 text-sm text-muted-foreground">Sem doentes marcados.</li>}

                          {ordenadas(s).map((a, indice) => (
                            <li
                              key={a.id}
                              className={cn('flex flex-wrap items-center justify-between gap-3 border-l-4 px-4 py-3 text-sm', arrasto?.id === a.id && 'opacity-50')}
                              draggable={podeReordenar(s) && s.agendamentos.length > 1}
                              onDragStart={(e) => {
                                e.dataTransfer.effectAllowed = 'move';
                                setArrasto({ sessao: s.id, id: a.id });
                              }}
                              onDragEnd={() => setArrasto(null)}
                              onDragOver={(e) => arrasto?.sessao === s.id && e.preventDefault()}
                              onDrop={(e) => {
                                e.preventDefault();

                                if (arrasto && arrasto.sessao === s.id && arrasto.id !== a.id) mover(s, arrasto.id, indice);

                                setArrasto(null);
                              }}
                              style={{ borderLeftColor: corCirurgiao(a.corId).forte, backgroundColor: corCirurgiao(a.corId).suave }}
                              title={`Cirurgião: ${a.cirurgiao}`}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                {podeReordenar(s) && s.agendamentos.length > 1 ? (
                                  <span className="flex shrink-0 items-center gap-0.5 text-muted-foreground">
                                    <GripVertical className="size-4 cursor-grab" aria-hidden />
                                    <span className="flex flex-col">
                                      <button type="button" aria-label={`Subir ${a.doente}`} title="Subir" disabled={indice === 0 || aEnviar} onClick={() => mover(s, a.id, indice - 1)} className="rounded hover:bg-muted disabled:opacity-30">
                                        <ChevronUp className="size-3.5" />
                                      </button>
                                      <button type="button" aria-label={`Descer ${a.doente}`} title="Descer" disabled={indice === s.agendamentos.length - 1 || aEnviar} onClick={() => mover(s, a.id, indice + 1)} className="rounded hover:bg-muted disabled:opacity-30">
                                        <ChevronDown className="size-3.5" />
                                      </button>
                                    </span>
                                  </span>
                                ) : null}
                                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium tabular-nums text-muted-foreground">{indice + 1}</span>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-medium">{a.doente}</span>
                                    <Badge variant={a.estado === 'operado' ? 'default' : a.estado === 'confirmado' ? 'success' : 'warning'}>
                                      {a.estado === 'operado' ? 'Operado' : a.estado === 'confirmado' ? 'Confirmado' : 'Marcado'}
                                    </Badge>
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    Proc. {a.processo} · {a.intervencao} · {a.duracaoMin} min
                                  </div>
                                  {a.estado === 'confirmado' && a.confirmadoEm && (
                                    <div className="text-xs text-muted-foreground">Confirmado a {descreveConfirmacao(a.confirmadoEm, a.confirmadoVia)}</div>
                                  )}
                                  {(a.proposta.dataLimite || a.proposta.notas) && (
                                    <div className="mt-0.5 space-y-0.5 text-xs">
                                      {a.proposta.dataLimite && a.estado !== 'operado' && (() => {
                                        const dias = Math.round((Date.parse(a.proposta.dataLimite + 'T00:00:00Z') - Date.parse(hoje + 'T00:00:00Z')) / 86_400_000);

                                        return (
                                          <Badge variant={dias < 0 ? 'destructive' : dias <= 30 ? 'warning' : 'muted'}>
                                            Limite SIGIC {new Date(a.proposta.dataLimite + 'T12:00:00').toLocaleDateString('pt-PT')} · {dias < 0 ? `ultrapassado há ${-dias} d` : dias === 0 ? 'termina hoje' : `faltam ${dias} d`}
                                          </Badge>
                                        );
                                      })()}
                                      {a.proposta.notas && (
                                        <p className="flex items-start gap-1 text-muted-foreground">
                                          <StickyNote className="mt-0.5 size-3 shrink-0" />
                                          <span className="whitespace-pre-line">{a.proposta.notas}</span>
                                        </p>
                                      )}
                                    </div>
                                  )}
                                  {a.realizada && (
                                    <div className="mt-0.5 text-xs">
                                      <span className="font-medium">Realizado:</span> {a.realizada.intervencao} · cir. {a.realizada.cirurgiao ?? '—'}
                                      {a.realizada.ajudante && ` · aj. ${a.realizada.ajudante}`}
                                      {a.realizada.anestesista && ` · anest. ${a.realizada.anestesista}`}
                                    </div>
                                  )}
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1" title="Cirurgião deste doente">
                                      <Stethoscope className="size-3" />
                                      {a.cirurgiao}
                                    </span>
                                    {a.ajudante && (
                                      <span className="flex items-center gap-1" title="Ajudante deste doente">
                                        <UserRound className="size-3" />
                                        {a.ajudante}
                                      </span>
                                    )}
                                    {(a.cirurgiaoId || a.ajudanteId) && <Badge variant="outline">equipa própria</Badge>}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1">
                                {(decide || a.alteravel) && a.estado !== 'operado' && s.data <= hoje && (
                                  <Button size="sm" disabled={aEnviar} onClick={() => setOperarDe({ sessao: s, agendamento: a })}>
                                    <ClipboardCheck />
                                    Confirmar cirurgia
                                  </Button>
                                )}
                                {(decide || a.alteravel) && a.estado === 'operado' && (
                                  <Button variant="ghost" size="sm" disabled={aEnviar} title="Desfazer o registo da cirurgia" onClick={() => correr(() => desfazerCirurgia(a.id))}>
                                    <Undo2 />
                                    Desfazer
                                  </Button>
                                )}
                                {a.estado !== 'operado' && a.alteravel && s.estado === 'aberta' && (
                                  <Button variant="ghost" size="sm" title="Cirurgião e ajudante deste doente" aria-label={`Equipa de ${a.doente}`} onClick={() => setEquipaDe({ sessao: s, agendamento: a })}>
                                    <Users />
                                    <span className="hidden 2xl:inline">Equipa</span>
                                  </Button>
                                )}
                                {a.estado !== 'operado' && a.editavel && <EditarProposta p={a.proposta} equipa={equipa} origens={origens} prioridades={prioridades} opcoes={opcoes} />}

                                {decide && a.estado === 'confirmado' && (
                                  <Button variant="ghost" size="sm" disabled={aEnviar} title="Desfazer a confirmação" onClick={() => correr(() => desconfirmarMarcacao(a.id))}>
                                    <Undo2 />
                                    Desconfirmar
                                  </Button>
                                )}
                                {decide && a.estado === 'marcado' && (
                                  <Button variant="outline" size="sm" disabled={aEnviar} onClick={() => setConfirmarDe({ id: a.id, doente: a.doente })}>
                                    <Check />
                                    Confirmar
                                  </Button>
                                )}

                                {a.estado !== 'operado' && a.alteravel && s.estado === 'aberta' && (
                                  <>
                                    <MoverPara sessoes={sessoes} atual={s.id} onMover={(sid) => correr(() => moverMarcacao(a.id, sid, a.duracaoMin))} />
                                    <Button variant="ghost" size="sm" disabled={aEnviar} onClick={() => correr(() => retirarMarcacao(a.id))}>
                                      Retirar
                                    </Button>
                                  </>
                                )}

                                {decide && a.estado !== 'operado' && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive hover:text-destructive"
                                    onClick={() =>
                                      setPedido({
                                        titulo: 'Cancelar marcação',
                                        descricao: `${a.doente} volta à lista de espera e o cirurgião é avisado.`,
                                        pedeMotivo: true,
                                        rotulo: 'Cancelar marcação',
                                        destrutivo: true,
                                        acao: (motivo) => cancelarMarcacao(a.id, motivo),
                                      })
                                    }
                                  >
                                    <X />
                                    Cancelar
                                  </Button>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>

                        {s.canceladas.length > 0 && (
                          <details className="border-t text-sm">
                            <summary className="cursor-pointer select-none px-4 py-2 text-muted-foreground hover:text-foreground">Canceladas ({s.canceladas.length})</summary>
                            <ul className="divide-y border-t">
                              {s.canceladas.map((a) => (
                                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
                                  <div className="min-w-0">
                                    <div className="font-medium text-muted-foreground line-through">{a.doente}</div>
                                    <div className="text-xs text-muted-foreground">
                                      Proc. {a.processo} · {a.duracaoMin} min{a.motivo ? ` · Motivo: ${a.motivo}` : ''}
                                    </div>
                                  </div>
                                  {(decide || a.alteravel) && s.estado === 'aberta' && (
                                    <Button variant="outline" size="sm" disabled={aEnviar} onClick={() => correr(() => reporMarcacao(a.id))}>
                                      <Undo2 />
                                      Repor marcação
                                    </Button>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </Card>
                    );
                  })}
              </section>
            ))}
        </>
      )}

      <ConfirmarDialogo pedido={pedido} aoFechar={() => setPedido(null)} />
      <RegistarCirurgia alvo={operarDe} equipa={equipa} anestesistas={anestesistas} intervencoes={opcoes.intervencoes} aoFechar={() => setOperarDe(null)} />
      <ConfirmarMarcacao alvo={confirmarDe} hoje={hoje} aoFechar={() => setConfirmarDe(null)} />
      <EditarEquipaMarcacao alvo={equipaDe} equipa={equipa} aoFechar={() => setEquipaDe(null)} />
      <EditarSessao s={aEditar} equipa={equipa} anestesistas={anestesistas}aberto={!!aEditar} aoFechar={() => setAEditar(null)} />
    </div>
  );
}

function MoverPara({ sessoes, atual, onMover }: { sessoes: SessaoMapa[]; atual: number; onMover: (id: number) => void }) {
  const destinos = sessoes.filter((x) => x.id !== atual && x.estado === 'aberta');

  if (destinos.length === 0) {
    return null;
  }

  return (
    <label className="relative inline-flex items-center">
      <ArrowRightLeft className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground" />
      <Select aria-label="Mover para outra sessão" value="" onChange={(e) => e.target.value && onMover(Number(e.target.value))} className="h-8 w-36 pl-7 text-xs">
        <option value="">Mover para…</option>
        {destinos.map((x) => (
          <option key={x.id} value={x.id}>
            {x.data} {x.inicio} · {x.cirurgiao}
          </option>
        ))}
      </Select>
    </label>
  );
}
