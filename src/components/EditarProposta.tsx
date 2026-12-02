'use client';

import { useActionState, useId, useRef } from 'react';
import { editarProposta } from '@/app/actions';
import MultiSelecao from './MultiSelecao';

type Dados = {
  id: number;
  doente: string;
  origem: string;
  patologia: string;
  intervencao: string;
  regime: string;
  prioridadeId: number;
  duracaoEstimadaMin: number | null;
};

const campo = 'w-full rounded border border-gray-300 px-2 py-1.5 text-sm';

export default function EditarProposta({
  p,
  origens,
  prioridades,
  opcoes,
}: {
  p: Dados;
  origens: string[];
  prioridades: { id: number; nome: string }[];
  opcoes: { patologias: string[]; intervencoes: string[]; origens: string[] };
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const listaOrigens = useId();
  const [estado, acao, aEnviar] = useActionState(async (anterior: Awaited<ReturnType<typeof editarProposta>>, f: FormData) => {
    const r = await editarProposta(anterior, f);

    if (!r?.erro) {
      dialogo.current?.close();
    }

    return r;
  }, undefined);

  return (
    <>
      <button className="text-gray-700 hover:underline" onClick={() => dialogo.current?.showModal()}>
        Editar
      </button>

      <dialog ref={dialogo} className="m-auto w-full max-w-2xl rounded border border-gray-200 p-0 text-left whitespace-normal backdrop:bg-black/30">
        <form action={acao} className="p-4 grid gap-4 sm:grid-cols-2">
          <h2 className="sm:col-span-2 font-semibold">Editar proposta · {p.doente}</h2>
          <input type="hidden" name="id" value={p.id} />

          <label className="block text-sm">
            <span className="block mb-1 text-gray-700">Origem</span>
            <input name="origem" required defaultValue={p.origem} list={listaOrigens} placeholder="Escolher ou escrever uma nova…" className={campo} />
          <datalist id={listaOrigens}>
            {origens.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
          </label>
          <label className="block text-sm">
            <span className="block mb-1 text-gray-700">Prioridade</span>
            <select name="prioridade_id" defaultValue={p.prioridadeId} className={campo}>
              {prioridades.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nome}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <MultiSelecao nome="patologia" rotulo="Patologias" opcoes={opcoes.patologias} inicial={p.patologia.split('; ')} />
          </div>
          <div className="sm:col-span-2">
            <MultiSelecao nome="intervencao" rotulo="Intervenções propostas" opcoes={opcoes.intervencoes} inicial={p.intervencao.split('; ')} />
          </div>
          <label className="block text-sm">
            <span className="block mb-1 text-gray-700">Regime</span>
            <select name="regime" defaultValue={p.regime} className={campo}>
              <option value="ambulatorio">Ambulatório</option>
              <option value="internado">Internado</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="block mb-1 text-gray-700">Duração estimada (min)</span>
            <input name="duracao_estimada_min" type="number" min={15} step={15} defaultValue={p.duracaoEstimadaMin ?? 60} className={campo} />
          </label>

          {estado?.erro && <p className="sm:col-span-2 text-sm text-red-600">{estado.erro}</p>}

          <div className="sm:col-span-2 flex gap-3">
            <button disabled={aEnviar} className="rounded bg-indigo-600 text-white px-4 py-2 text-sm font-medium disabled:opacity-50">
              Guardar
            </button>
            <button type="button" className="text-sm text-gray-600 hover:underline" onClick={() => dialogo.current?.close()}>
              Cancelar
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
