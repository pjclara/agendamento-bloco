'use client';

import { useActionState, useEffect, useId } from 'react';
import { criarProposta } from '@/app/actions';
import MultiSelecao from './MultiSelecao';
import { useToastEstado } from './Toast';

const campo = 'w-full rounded border border-gray-300 px-2 py-1.5 text-sm';

function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="block mb-1 text-gray-700">{rotulo}</span>
      {children}
    </label>
  );
}

export default function FormProposta({
  blocoId,
  agendar = false,
  onCriada,
  origens,
  prioridades,
  opcoes,
}: {
  blocoId: number;
  agendar?: boolean;
  onCriada?: (propostaId: number) => void;
  origens: string[];
  prioridades: { id: number; nome: string }[];
  opcoes: { patologias: string[]; intervencoes: string[]; origens: string[] };
}) {
  const [estado, acao, aEnviar] = useActionState(criarProposta, undefined);
  useToastEstado(estado);

  useEffect(() => {
    if (estado?.id && onCriada) {
      onCriada(estado.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);
  const listaOrigens = useId();

  return (
    <form action={acao} className={'grid gap-4 sm:grid-cols-2 bg-white p-4 ' + (onCriada ? '' : 'max-w-2xl rounded border border-gray-200')}>
      <input type="hidden" name="bloco_id" value={blocoId} />
      {agendar && <input type="hidden" name="agendar" value="1" />}
      {onCriada && <input type="hidden" name="modal" value="1" />}

      <Campo rotulo="Nome do doente">
        <input name="nome" required className={campo} />
      </Campo>
      <Campo rotulo="N.º de processo">
        <input name="numero_processo" required className={campo} />
      </Campo>
      <Campo rotulo="Origem">
        <input name="origem" required list={listaOrigens} placeholder="Escolher ou escrever uma nova…" className={campo} />
          <datalist id={listaOrigens}>
            {origens.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
      </Campo>
      <Campo rotulo="Prioridade">
        <select name="prioridade_id" required defaultValue={prioridades.at(-1)?.id} className={campo}>
          {prioridades.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
      </Campo>
      <div className="sm:col-span-2">
        <MultiSelecao nome="patologia" rotulo="Patologias" opcoes={opcoes.patologias} />
      </div>
      <div className="sm:col-span-2">
        <MultiSelecao nome="intervencao" rotulo="Intervenções propostas" opcoes={opcoes.intervencoes} />
      </div>
      <Campo rotulo="Regime">
        <select name="regime" className={campo}>
          <option value="ambulatorio">Ambulatório</option>
          <option value="internado">Internado</option>
        </select>
      </Campo>
      <Campo rotulo="Duração estimada (min)">
        <input name="duracao_estimada_min" type="number" min={15} step={15} defaultValue={60} className={campo} />
      </Campo>


      <div className="sm:col-span-2">
        <button disabled={aEnviar} className="rounded bg-indigo-600 text-white px-4 py-2 text-sm font-medium disabled:opacity-50">
          {agendar ? 'Registar e escolher o dia' : 'Registar em lista'}
        </button>
      </div>
    </form>
  );
}
