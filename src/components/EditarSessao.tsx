'use client';

import { useActionState } from 'react';
import { editarSessao } from '@/app/actions';
import type { SessaoMapa } from '@/lib/consultas';

type Pessoa = { id: number; nome: string };

const campo = 'rounded border border-gray-300 px-2 py-1 text-sm';

export default function EditarSessao({ s, equipa }: { s: SessaoMapa; equipa: Pessoa[] }) {
  const [estado, acao, aEnviar] = useActionState(editarSessao, undefined);

  const select = (nome: string, rotulo: string, valor: number | null, obrigatorio: boolean) => (
    <label className="text-xs text-gray-600">
      {rotulo}
      <select name={nome} required={obrigatorio} defaultValue={valor ?? ''} className={campo + ' block'}>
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
    <details className="border-b border-gray-100">
      <summary className="cursor-pointer px-3 py-1.5 text-xs text-indigo-600">Editar sessão</summary>
      <form action={acao} className="px-3 pb-3 flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={s.id} />
        <label className="text-xs text-gray-600">
          Data
          {s.origem === 'avulsa' ? (
            <input type="date" name="data" defaultValue={s.data} required className={campo + ' block'} />
          ) : (
            <>
              <input type="hidden" name="data" value={s.data} />
              <span className={campo + ' block bg-gray-50 text-gray-500'}>{s.data}</span>
            </>
          )}
        </label>
        <label className="text-xs text-gray-600">
          Início
          <input type="time" name="inicio" defaultValue={s.inicio} required className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Fim
          <input type="time" name="fim" defaultValue={s.fim} required className={campo + ' block'} />
        </label>
        {select('cirurgiao_id', 'Cirurgião', s.cirurgiaoId, true)}
        {select('ajudante_id', 'Ajudante', s.ajudanteId, false)}
        {select('anestesista_id', 'Anestesista', s.anestesistaId, false)}
        <button disabled={aEnviar} className="rounded bg-indigo-600 text-white px-3 py-1.5 text-sm disabled:opacity-50">
          Guardar
        </button>
        {estado?.erro && <p className="w-full text-sm text-red-600">{estado.erro}</p>}
      </form>
    </details>
  );
}
