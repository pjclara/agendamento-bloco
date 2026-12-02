'use client';

import { CalendarPlus, ClipboardList, SearchX, StickyNote, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import EditarProposta from '@/components/EditarProposta';
import RemoverDaLista from '@/components/RemoverDaLista';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/select';
import { corCirurgiao } from '@/lib/cor';

export type LinhaLista = {
  id: number;
  doente: string;
  processo: string;
  origem: string;
  patologia: string;
  intervencao: string;
  regime: string;
  prioridade: string;
  prioridadeId: number;
  cirurgiao: string;
  cirurgiaoId: number;
  ajudante: string | null;
  ajudanteId: number | null;
  duracaoEstimadaMin: number | null;
  notas: string | null;
  dataLimite: string | null;
  /** dias até ao limite do SIGIC (negativo = ultrapassado) */
  diasParaLimite: number | null;
  diasEmLista: number;
  /** o utilizador pode editar/retirar esta proposta */
  gere: boolean;
};

const POR_PAGINA = 15;
const dataCurta = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Limite do SIGIC: vermelho se ultrapassado, amarelo nos 30 dias finais. */
function Limite({ l }: { l: LinhaLista }) {
  if (!l.dataLimite || l.diasParaLimite === null) {
    return null;
  }

  const d = l.diasParaLimite;
  const texto = d < 0 ? `ultrapassado há ${-d} d` : d === 0 ? 'termina hoje' : `faltam ${d} d`;

  return (
    <Badge variant={d < 0 ? 'destructive' : d <= 30 ? 'warning' : 'muted'} title={`Limite do SIGIC: ${dataCurta(l.dataLimite)}`}>
      Limite {dataCurta(l.dataLimite)} · {texto}
    </Badge>
  );
}
const REGIME: Record<string, string> = { ambulatorio: 'Ambulatório', internado: 'Internado' };
const TOM: Record<string, 'destructive' | 'warning' | 'muted'> = { Urgente: 'destructive', Prioritário: 'warning', Normal: 'muted' };

export default function ListaEsperaTabela({
  linhas,
  total,
  pesquisa,
  blocoId,
  agendar,
  equipa,
  origens,
  prioridades,
  opcoes,
}: {
  linhas: LinhaLista[];
  total: number;
  pesquisa: string;
  blocoId: number;
  agendar: boolean;
  equipa: { id: number; nome: string }[];
  origens: string[];
  prioridades: { id: number; nome: string }[];
  opcoes: { patologias: string[]; intervencoes: string[]; origens: string[] };
}) {
  const [prioridade, setPrioridade] = useState('');
  const [regime, setRegime] = useState('');
  const [pagina, setPagina] = useState(0);

  const filtradas = useMemo(
    () => linhas.filter((l) => (!prioridade || l.prioridade === prioridade) && (!regime || l.regime === regime)),
    [linhas, prioridade, regime],
  );

  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const atual = Math.min(pagina, paginas - 1);
  const visiveis = filtradas.slice(atual * POR_PAGINA, (atual + 1) * POR_PAGINA);
  const filtrado = !!(prioridade || regime || pesquisa);

  const filtro = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    set(e.target.value);
    setPagina(0);
  };

  const acoes = (l: LinhaLista) => (
    <div className="flex items-center justify-end gap-1">
      {agendar && (
        <Button asChild size="sm" variant="outline">
          <Link href={`/mapa?bloco=${blocoId}&proposta=${l.id}`}>
            <CalendarPlus />
            Agendar
          </Link>
        </Button>
      )}
      {l.gere && (
        <>
          <EditarProposta p={l} equipa={equipa} origens={origens} prioridades={prioridades} opcoes={opcoes} />
          <RemoverDaLista propostaId={l.id} doente={l.doente} />
        </>
      )}
    </div>
  );

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <Select aria-label="Filtrar por prioridade" value={prioridade} onChange={filtro(setPrioridade)}>
          <option value="">Todas as prioridades</option>
          {prioridades.map((p) => (
            <option key={p.id}>{p.nome}</option>
          ))}
        </Select>
        <Select aria-label="Filtrar por regime" value={regime} onChange={filtro(setRegime)}>
          <option value="">Todos os regimes</option>
          <option value="ambulatorio">Ambulatório</option>
          <option value="internado">Internado</option>
        </Select>

        {pesquisa && (
          <Button asChild variant="secondary" size="sm">
            <Link href={`/lista?bloco=${blocoId}`}>
              Pesquisa: “{pesquisa}”
              <X />
            </Link>
          </Button>
        )}
        {(prioridade || regime) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setPrioridade('');
              setRegime('');
            }}
          >
            Limpar filtros
          </Button>
        )}

        <span className="ml-auto text-sm text-muted-foreground">
          {filtrado ? `${filtradas.length} de ${total}` : total} {total === 1 ? 'doente' : 'doentes'}
        </span>
      </div>

      {filtradas.length === 0 ? (
        <div className="p-4">
          {filtrado ? (
            <EmptyState icon={SearchX} titulo="Nenhum doente corresponde aos filtros" descricao="Experimente limpar os filtros ou mudar a pesquisa." />
          ) : (
            <EmptyState icon={ClipboardList} titulo="Sem doentes em lista" descricao="Quando se registar uma proposta, o doente aparece aqui." />
          )}
        </div>
      ) : (
        <>
          {/* Ecrãs largos: tabela */}
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Prioridade</th>
                  <th className="px-4 py-2.5">Doente</th>
                  <th className="px-4 py-2.5">Patologia e intervenção</th>
                  <th className="px-4 py-2.5">Regime</th>
                  <th className="px-4 py-2.5">Cirurgião</th>
                  <th className="whitespace-nowrap px-4 py-2.5 text-right">Em lista</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {visiveis.map((l) => (
                  <tr key={l.id} className="transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <Badge variant={TOM[l.prioridade] ?? 'muted'}>{l.prioridade}</Badge>
                    </td>
                    <td className="min-w-44 px-4 py-3">
                      <div className="font-medium">{l.doente}</div>
                      <div className="text-xs text-muted-foreground">
                        Proc. {l.processo} · {l.origem}
                      </div>
                    </td>
                    <td className="max-w-sm px-4 py-3">
                      <div>{l.intervencao}</div>
                      <div className="text-xs text-muted-foreground">{l.patologia}</div>
                      {l.dataLimite && (
                        <div className="mt-1">
                          <Limite l={l} />
                        </div>
                      )}
                      {l.notas && (
                        <div className="mt-1 flex items-start gap-1 text-xs text-muted-foreground" title={l.notas}>
                          <StickyNote className="mt-0.5 size-3 shrink-0" />
                          <span className="line-clamp-2 whitespace-pre-line">{l.notas}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">{REGIME[l.regime] ?? l.regime}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-flex items-center gap-2">
                        <span className="size-2.5 rounded-full" style={{ backgroundColor: corCirurgiao(l.cirurgiaoId).forte }} />
                        {l.cirurgiao}
                      </span>
                      {l.ajudante && <div className="mt-0.5 text-xs text-muted-foreground">aj. {l.ajudante}</div>}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className={l.diasEmLista > 90 ? 'font-medium text-destructive' : ''}>{l.diasEmLista} d</span>
                    </td>
                    <td className="px-4 py-3">{acoes(l)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Telemóvel: cartões */}
          <ul className="divide-y md:hidden">
            {visiveis.map((l) => (
              <li key={l.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium">{l.doente}</div>
                    <div className="text-xs text-muted-foreground">
                      Proc. {l.processo} · {l.origem}
                    </div>
                  </div>
                  <Badge variant={TOM[l.prioridade] ?? 'muted'}>{l.prioridade}</Badge>
                </div>
                <p className="text-sm">{l.intervencao}</p>
                {l.dataLimite && <Limite l={l} />}
                {l.notas && (
                  <p className="flex items-start gap-1 text-xs text-muted-foreground">
                    <StickyNote className="mt-0.5 size-3 shrink-0" />
                    <span className="whitespace-pre-line">{l.notas}</span>
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {l.patologia} · {REGIME[l.regime] ?? l.regime} · {l.cirurgiao} · {l.diasEmLista} dias em lista
                </p>
                {acoes(l)}
              </li>
            ))}
          </ul>

          {paginas > 1 && (
            <div className="flex items-center justify-between gap-3 border-t p-3 text-sm">
              <span className="text-muted-foreground">
                {atual * POR_PAGINA + 1}–{Math.min((atual + 1) * POR_PAGINA, filtradas.length)} de {filtradas.length}
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={atual === 0} onClick={() => setPagina(atual - 1)}>
                  Anterior
                </Button>
                <span className="tabular-nums text-muted-foreground">
                  {atual + 1} / {paginas}
                </span>
                <Button variant="outline" size="sm" disabled={atual >= paginas - 1} onClick={() => setPagina(atual + 1)}>
                  Seguinte
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
