'use client';

import { useActionState } from 'react';
import { criarSessaoAvulsa } from '@/app/actions';

type Pessoa = { id: number; nome: string };

const campo = 'rounded border border-gray-300 px-2 py-1 text-sm';

export default function NovaSessao({ blocoId, equipa }: { blocoId: number; equipa: Pessoa[] }) {
  const [estado, acao, aEnviar] = useActionState(criarSessaoAvulsa, undefined);

  const select = (nome: string, rotulo: string, obrigatorio: boolean) => (
    <label className="text-xs text-gray-600">
      {rotulo}
      <select name={nome} required={obrigatorio} className={campo + ' block'}>
        {!obrigatorio && <option value="">—</option>}
        {equipa.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <details className="rounded border border-gray-200 bg-white">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium">+ Sessão avulsa</summary>
      <form action={acao} className="p-3 flex flex-wrap items-end gap-3 border-t border-gray-100">
        <input type="hidden" name="bloco_id" value={blocoId} />
        <label className="text-xs text-gray-600">
          Data
          <input type="date" name="data" required className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Início
          <input type="time" name="inicio" required className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Fim
          <input type="time" name="fim" required className={campo + ' block'} />
        </label>
        {select('cirurgiao_id', 'Cirurgião', true)}
        {select('ajudante_id', 'Ajudante', false)}
        {select('anestesista_id', 'Anestesista', false)}
        <button disabled={aEnviar} className="rounded bg-indigo-600 text-white px-3 py-1.5 text-sm disabled:opacity-50">
          Criar
        </button>
        {estado?.erro && <p className="w-full text-sm text-red-600">{estado.erro}</p>}
      </form>
    </details>
  );
}
