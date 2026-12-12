'use client';

import { ClipboardCheck, Pencil, SearchX, Syringe, UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { corCirurgiao } from '@/lib/cor';
import EditarCirurgia from './EditarCirurgia';

export type LinhaOperado = {
  id: number;
  data: string;
  doente: string;
  processo: string;
  patologia: string;
  origem: string;
  intervencao: string;
  diferente: boolean;
  cirurgiaoId: number | null;
  cirurgiao: string | null;
  ajudanteId: number | null;
  anestesistaId: number | null;
  ajudante: string | null;
  anestesista: string | null;
};

const POR_PAGINA = 20;
const dataPt = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' });

type Pessoa = { id: number; nome: string };

export default function OperadosTabela({
  linhas,
  podeEditar = false,
  equipa = [],
  anestesistas = [],
  intervencoes = [],
  patologias = [],
}: {
  linhas: LinhaOperado[];
  podeEditar?: boolean;
  equipa?: Pessoa[];
  anestesistas?: Pessoa[];
  intervencoes?: string[];
  patologias?: string[];
}) {
  const [aEditar, setAEditar] = useState<LinhaOperado | null>(null);
  // a permissão final (cirurgião responsável) é validada no servidor
  const botao = (l: LinhaOperado) =>
    podeEditar && (
      <Button variant="ghost" size="sm" onClick={() => setAEditar(l)}>
        <Pencil />
        Editar
      </Button>
    );
  const [q, setQ] = useState('');
  const [cirurgiao, setCirurgiao] = useState('');
  const [origem, setOrigem] = useState('');
  const [pagina, setPagina] = useState(0);

  const cirurgioes = useMemo(() => [...new Set(linhas.map((l) => l.cirurgiao).filter((x): x is string => !!x))].sort(), [linhas]);

  const origens = useMemo(() => [...new Set(linhas.map((l) => l.origem).filter(Boolean))].sort(), [linhas]);

  const filtradas = useMemo(() => {
    const t = q.trim().toLowerCase();

    return linhas.filter(
      (l) => (!cirurgiao || l.cirurgiao === cirurgiao) && (!origem || l.origem === origem) && (!t || [l.doente, l.processo, l.intervencao, l.patologia].some((v) => v.toLowerCase().includes(t))),
    );
  }, [linhas, q, cirurgiao, origem]);

  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const atual = Math.min(pagina, paginas - 1);
  const visiveis = filtradas.slice(atual * POR_PAGINA, (atual + 1) * POR_PAGINA);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <Input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPagina(0);
          }}
          placeholder="Doente, processo, intervenção…"
          aria-label="Pesquisar operados"
          className="max-w-xs"
        />
        <Select
          aria-label="Filtrar por cirurgião"
          value={cirurgiao}
          onChange={(e) => {
            setCirurgiao(e.target.value);
            setPagina(0);
          }}
        >
          <option value="">Todos os cirurgiões</option>
          {cirurgioes.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select
          aria-label="Filtrar por origem"
          value={origem}
          onChange={(e) => {
            setOrigem(e.target.value);
            setPagina(0);
          }}
        >
          <option value="">Todas as origens</option>
          {origens.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </Select>
        {(q || cirurgiao || origem) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ('');
              setCirurgiao('');
              setOrigem('');
            }}
          >
            Limpar filtros
          </Button>
        )}
        <span className="ml-auto text-sm text-muted-foreground">
          {filtradas.length === linhas.length ? linhas.length : `${filtradas.length} de ${linhas.length}`} {linhas.length === 1 ? 'doente' : 'doentes'}
        </span>
      </div>

      {filtradas.length === 0 ? (
        <div className="p-4">
          {linhas.length === 0 ? (
            <EmptyState icon={ClipboardCheck} titulo="Sem doentes operados neste período" descricao="As cirurgias confirmadas nas Sessões aparecem aqui." />
          ) : (
            <EmptyState icon={SearchX} titulo="Nenhum doente corresponde aos filtros" descricao="Experimente limpar os filtros." />
          )}
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Data</th>
                  <th className="px-4 py-2.5">Doente</th>
                  <th className="px-4 py-2.5">Intervenção realizada</th>
                  <th className="px-4 py-2.5">Equipa</th>
                  {podeEditar && <th className="px-4 py-2.5" />}
                </tr>
              </thead>
              <tbody className="divide-y">
                {visiveis.map((l) => (
                  <tr key={l.id} className="transition-colors hover:bg-muted/40">
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">{dataPt(l.data)}</td>
                    <td className="min-w-44 px-4 py-3">
                      <div className="font-medium">{l.doente}</div>
                      <div className="text-xs text-muted-foreground">Proc. {l.processo}</div>
                    </td>
                    <td className="max-w-sm px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {l.intervencao}
                        {l.diferente && (
                          <Badge variant="warning" title="Diferente da intervenção proposta">
                            alterada
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">{l.patologia}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex items-center gap-2 text-sm">
                        {l.cirurgiaoId && <span className="size-2.5 rounded-full" style={{ backgroundColor: corCirurgiao(l.cirurgiaoId).forte }} />}
                        {l.cirurgiao ?? '—'}
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-x-3 text-muted-foreground">
                        {l.ajudante && (
                          <span className="flex items-center gap-1" title="Ajudante">
                            <UserRound className="size-3" />
                            {l.ajudante}
                          </span>
                        )}
                        {l.anestesista && (
                          <span className="flex items-center gap-1" title="Anestesista">
                            <Syringe className="size-3" />
                            {l.anestesista}
                          </span>
                        )}
                      </div>
                    </td>
                    {podeEditar && <td className="px-4 py-3 text-right">{botao(l)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y md:hidden">
            {visiveis.map((l) => (
              <li key={l.id} className="space-y-1 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium">{l.doente}</div>
                    <div className="text-xs text-muted-foreground">Proc. {l.processo}</div>
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">{dataPt(l.data)}</span>
                </div>
                <p className="text-sm">{l.intervencao}</p>
                <p className="text-xs text-muted-foreground">
                  cir. {l.cirurgiao ?? '—'}
                  {l.ajudante && ` · aj. ${l.ajudante}`}
                  {l.anestesista && ` · anest. ${l.anestesista}`}
                </p>
                {botao(l)}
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

      <EditarCirurgia alvo={aEditar} equipa={equipa} anestesistas={anestesistas} intervencoes={intervencoes} patologias={patologias} aoFechar={() => setAEditar(null)} />
    </Card>
  );
}
