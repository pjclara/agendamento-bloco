'use client';

import { useState, useTransition } from 'react';
import {
  apagarSessao,
  cancelarMarcacao,
  confirmarMarcacao,
  estadoSessao,
  marcar,
  moverMarcacao,
  retirarMarcacao,
  type Resultado,
} from '@/app/actions';
import type { SessaoMapa } from '@/lib/consultas';
import EditarProposta from './EditarProposta';
import EditarSessao from './EditarSessao';
import NovaPropostaModal from './NovaPropostaModal';
import { mostrarResultado } from './Toast';

type Lista = { id: number; doente: string; processo: string; intervencao: string; duracaoEstimadaMin: number | null }[];

const COR_ESTADO: Record<string, string> = {
  marcado: 'bg-amber-100 text-amber-800',
  confirmado: 'bg-green-100 text-green-800',
};

export default function ListaSessoes({
  sessoes,
  emLista,
  perfil,
  blocoId,
  propostaInicial,
  hoje,
  equipa,
  origens,
  prioridades,
  opcoes,
}: {
  sessoes: SessaoMapa[];
  emLista: Lista;
  perfil: string;
  blocoId: number;
  propostaInicial: number | null;
  hoje: string;
  equipa: { id: number; nome: string }[];
  origens: string[];
  prioridades: { id: number; nome: string }[];
  opcoes: { patologias: string[]; intervencoes: string[]; origens: string[] };
}) {
  const [aEnviar, iniciar] = useTransition();
  const [proposta, setProposta] = useState<number | null>(propostaInicial);
  const gere = perfil === 'coordenacao' || perfil === 'admin';
  const decide = gere || perfil === 'secretariado';
  const marca = gere || perfil === 'cirurgiao';

  const correr = (fn: () => Promise<Resultado>) =>
    iniciar(async () => {
      const r = await fn();
      mostrarResultado(r);
    });

  const escolhida = emLista.find((p) => p.id === proposta) ?? null;

  const dias = [...new Set(sessoes.map((s) => s.data))];

  // Separador por omissão: o dia de hoje ou, não havendo sessões hoje, o próximo dia com sessões.
  const porOmissao = dias.find((d) => d >= hoje) ?? dias.at(-1) ?? null;
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const diaAtivo = escolhido && dias.includes(escolhido) ? escolhido : porOmissao;
  const rotuloDia = (d: string, opcoes: Intl.DateTimeFormatOptions) => new Date(d + 'T12:00:00').toLocaleDateString('pt-PT', opcoes);

  return (
    <div className="space-y-4">

      {marca && (
        <div className="rounded border border-gray-200 bg-white p-3 text-sm flex flex-wrap items-center gap-2">
          <label className="font-medium">Doente a agendar:</label>
          <select
            value={proposta ?? ''}
            onChange={(e) => setProposta(e.target.value ? Number(e.target.value) : null)}
            className="rounded border border-gray-300 px-2 py-1"
          >
            <option value="">— escolher da lista —</option>
            {emLista.map((p) => (
              <option key={p.id} value={p.id}>
                {p.doente} · {p.intervencao}
              </option>
            ))}
          </select>
          <NovaPropostaModal blocoId={blocoId} origens={origens} prioridades={prioridades} opcoes={opcoes} aoCriar={(id) => setProposta(id)} />
          {escolhida && <span className="text-gray-500">Duração estimada: {escolhida.duracaoEstimadaMin ?? 60} min</span>}
        </div>
      )}

      {sessoes.length === 0 && <p className="text-gray-500">Sem sessões neste período.</p>}

      {dias.length > 0 && (
        <div role="tablist" aria-label="Dias com sessões" className="flex gap-1 overflow-x-auto border-b border-gray-200">
          {dias.map((dia) => {
            const ativo = dia === diaAtivo;
            const contagens = sessoes.filter((s) => s.data === dia).map((s) => s.agendamentos.length);
            const total = contagens.reduce((t, n) => t + n, 0);

            return (
              <button
                key={dia}
                role="tab"
                aria-selected={ativo}
                onClick={() => setEscolhido(dia)}
                className={
                  'shrink-0 px-3 py-2 text-sm border-b-2 -mb-px ' +
                  (ativo ? 'border-indigo-600 text-indigo-700 font-medium' : 'border-transparent text-gray-600 hover:text-gray-900')
                }
              >
                {rotuloDia(dia, { weekday: 'short', day: 'numeric', month: 'short' })}
                {dia === hoje && <span className="ml-1 rounded bg-indigo-100 px-1 text-xs text-indigo-700">hoje</span>}
                <span
                  title={`${total} ${total === 1 ? 'doente agendado' : 'doentes agendados'}${contagens.length > 1 ? ` (${contagens.join(' + ')} por sessão)` : ''}`}
                  className={'ml-1.5 rounded-full px-1.5 text-xs font-medium ' + (total > 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-400')}
                >
                  {contagens.join(' + ')}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {dias
        .filter((dia) => dia === diaAtivo)
        .map((dia) => (
        <section key={dia} role="tabpanel" className="space-y-2">
          <h2 className="text-sm font-semibold text-gray-700">{rotuloDia(dia, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>

          {sessoes
            .filter((s) => s.data === dia)
            .map((s) => (
              <article key={s.id} className="rounded border border-gray-200 bg-white">
                <header className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-gray-100">
                  <div>
                    <div className="font-medium">
                      {s.inicio}–{s.fim}{' '}
                      <span className="ml-1 rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-medium text-indigo-700">
                        {s.agendamentos.length} {s.agendamentos.length === 1 ? 'doente' : 'doentes'}
                      </span>{' '}
                      <span className="text-xs text-gray-500">
                        ({s.duracaoUsadaMin}/{s.duracaoSessaoMin} min)
                      </span>
                      {s.estado !== 'aberta' && (
                        <span className="ml-2 text-xs rounded bg-gray-200 px-1.5 py-0.5">{s.estado}</span>
                      )}
                    </div>
                    <div className="text-xs text-gray-600">
                      {s.cirurgiao}
                      {s.ajudante && ` · aj. ${s.ajudante}`}
                      {s.anestesista && ` · anest. ${s.anestesista}`}
                    </div>
                    {s.conflitos.length > 0 && (
                      <div className="text-xs text-red-600">Conflito de equipa: {s.conflitos.join('; ')}</div>
                    )}
                  </div>

                  <div className="flex gap-2 text-sm">
                    {marca && s.estado === 'aberta' && proposta && (
                      <button
                        disabled={aEnviar}
                        className="rounded bg-indigo-600 text-white px-2 py-1 hover:bg-indigo-700 disabled:opacity-50"
                        onClick={() => correr(() => marcar(s.id, proposta, escolhida?.duracaoEstimadaMin ?? 60))}
                      >
                        Marcar aqui
                      </button>
                    )}
                    {gere && s.estado !== 'libertada' && (
                      <button className="text-gray-600 hover:underline" onClick={() => correr(() => estadoSessao(s.id, 'libertada'))}>
                        Libertar
                      </button>
                    )}
                    {gere && s.estado !== 'aberta' && (
                      <button className="text-gray-600 hover:underline" onClick={() => correr(() => estadoSessao(s.id, 'aberta'))}>
                        Reabrir
                      </button>
                    )}
                    {gere && !s.modeloSessaoId && (
                      <button
                        className="text-red-600 hover:underline"
                        onClick={() => {
                          if (window.confirm(`Apagar a sessão de ${s.data} (${s.inicio}–${s.fim})?`)) correr(() => apagarSessao(s.id));
                        }}
                      >
                        Apagar
                      </button>
                    )}
                  </div>
                </header>

                {gere && <EditarSessao s={s} equipa={equipa} />}

                <ul className="divide-y divide-gray-100">
                  {s.agendamentos.length === 0 && <li className="px-3 py-2 text-sm text-gray-400">Sem doentes marcados.</li>}

                  {s.agendamentos.map((a) => (
                    <li key={a.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div>
                        <span className="text-gray-400 mr-2">{a.ordem}.</span>
                        <span className="font-medium">{a.doente}</span>{' '}
                        <span className="text-xs text-gray-500">
                          Proc. {a.processo} · {a.intervencao} · {a.duracaoMin} min
                        </span>{' '}
                        <span className={'text-xs rounded px-1.5 py-0.5 ' + (COR_ESTADO[a.estado] ?? '')}>{a.estado}</span>
                      </div>

                      <div className="flex gap-3">
                        {a.editavel && <EditarProposta p={a.proposta} origens={origens} prioridades={prioridades} opcoes={opcoes} />}
                        {decide && a.estado === 'marcado' && (
                          <button className="text-green-700 hover:underline" onClick={() => correr(() => confirmarMarcacao(a.id))}>
                            Confirmar
                          </button>
                        )}
                        {decide && (
                          <button
                            className="text-red-600 hover:underline"
                            onClick={() => {
                              const motivo = window.prompt('Motivo do cancelamento:');
                              if (motivo) correr(() => cancelarMarcacao(a.id, motivo));
                            }}
                          >
                            Cancelar
                          </button>
                        )}
                        {a.alteravel && s.estado === 'aberta' && (
                          <>
                            <MoverPara sessoes={sessoes} atual={s.id} onMover={(sid) => correr(() => moverMarcacao(a.id, sid, a.duracaoMin))} />
                            <button className="text-gray-600 hover:underline" onClick={() => correr(() => retirarMarcacao(a.id))}>
                              Retirar
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
        </section>
      ))}
    </div>
  );
}

function MoverPara({ sessoes, atual, onMover }: { sessoes: SessaoMapa[]; atual: number; onMover: (id: number) => void }) {
  return (
    <select
      value=""
      onChange={(e) => e.target.value && onMover(Number(e.target.value))}
      className="rounded border border-gray-300 px-1 py-0.5 text-xs"
    >
      <option value="">Mover para…</option>
      {sessoes
        .filter((x) => x.id !== atual && x.estado === 'aberta')
        .map((x) => (
          <option key={x.id} value={x.id}>
            {x.data} {x.inicio} · {x.cirurgiao}
          </option>
        ))}
    </select>
  );
}
