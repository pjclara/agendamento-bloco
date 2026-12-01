'use client';

import { useActionState } from 'react';
import { criarBloco, editarBloco } from '@/app/actions';

type Bloco = { id: number; nome: string; instituicao: string };

const campo = 'rounded border border-gray-300 px-2 py-1 text-sm';
const botao = 'rounded bg-indigo-600 text-white px-3 py-1.5 text-sm disabled:opacity-50';

function Novo() {
  const [estado, acao, aEnviar] = useActionState(criarBloco, undefined);

  return (
    <details className="rounded border border-gray-200 bg-white">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium">+ Novo bloco</summary>
      <form action={acao} className="p-3 flex flex-wrap items-end gap-3 border-t border-gray-100">
        <label className="text-xs text-gray-600">
          Nome
          <input name="nome" required className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Instituição
          <input name="instituicao" required className={campo + ' block'} />
        </label>
        <button disabled={aEnviar} className={botao}>
          Criar
        </button>
        {estado?.erro && <p className="w-full text-sm text-red-600">{estado.erro}</p>}
      </form>
    </details>
  );
}

function Linha({ b }: { b: Bloco }) {
  const [estado, acao, aEnviar] = useActionState(editarBloco, undefined);

  return (
    <li className="rounded border border-gray-200 bg-white p-3">
      <form action={acao} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={b.id} />
        <label className="text-xs text-gray-600">
          Nome
          <input name="nome" defaultValue={b.nome} required className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Instituição
          <input name="instituicao" defaultValue={b.instituicao} required className={campo + ' block'} />
        </label>
        <button disabled={aEnviar} className={botao}>
          Guardar
        </button>
        {estado?.erro && <p className="w-full text-sm text-red-600">{estado.erro}</p>}
      </form>
    </li>
  );
}

export default function GestaoBlocos({ blocos }: { blocos: Bloco[] }) {
  return (
    <div className="space-y-3">
      <Novo />
      <ul className="space-y-3">
        {blocos.map((b) => (
          <Linha key={b.id} b={b} />
        ))}
      </ul>
    </div>
  );
}
