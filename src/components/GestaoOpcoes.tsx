'use client';

import { useActionState } from 'react';
import { apagarOpcao, criarOpcao, renomearOpcao } from '@/app/actions';

type Opcao = { id: number; tipo: string; nome: string };

const campo = 'rounded border border-gray-300 px-2 py-1 text-sm';
const botao = 'rounded bg-indigo-600 text-white px-3 py-1.5 text-sm disabled:opacity-50';

function Nova({ tipo, rotulo }: { tipo: string; rotulo: string }) {
  const [estado, acao, aEnviar] = useActionState(criarOpcao, undefined);

  return (
    <form action={acao} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="tipo" value={tipo} />
      <input name="nome" required placeholder={`Nova ${rotulo}`} className={campo + ' flex-1 min-w-48'} />
      <button disabled={aEnviar} className={botao}>
        Adicionar
      </button>
      {estado?.erro && <p className="w-full text-sm text-red-600">{estado.erro}</p>}
    </form>
  );
}

function Linha({ o }: { o: Opcao }) {
  const [estado, acao, aEnviar] = useActionState(renomearOpcao, undefined);

  return (
    <li className="py-2 space-y-1">
      <form action={acao} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={o.id} />
        <input name="nome" defaultValue={o.nome} required className={campo + ' flex-1 min-w-48'} />
        <button disabled={aEnviar} className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50 disabled:opacity-50">
          Guardar
        </button>
        <button
          type="button"
          className="text-red-600 text-sm hover:underline"
          onClick={() => window.confirm(`Apagar "${o.nome}" do catálogo? As propostas existentes mantêm o texto.`) && apagarOpcao(o.id)}
        >
          Apagar
        </button>
      </form>
      {estado?.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
    </li>
  );
}

function Secao({ titulo, tipo, rotulo, opcoes }: { titulo: string; tipo: string; rotulo: string; opcoes: Opcao[] }) {
  return (
    <section className="rounded border border-gray-200 bg-white p-3 space-y-3">
      <h2 className="font-medium">{titulo}</h2>
      <Nova tipo={tipo} rotulo={rotulo} />
      <ul className="divide-y divide-gray-100">
        {opcoes.length === 0 && <li className="py-2 text-sm text-gray-500">Sem opções.</li>}
        {opcoes.map((o) => (
          <Linha key={o.id} o={o} />
        ))}
      </ul>
      <p className="text-xs text-gray-500">Mudar o nome atualiza também as propostas que a usam. Apagar só tira das sugestões.</p>
    </section>
  );
}

export default function GestaoOpcoes({ opcoes }: { opcoes: Opcao[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Secao titulo="Patologias" tipo="patologia" rotulo="patologia" opcoes={opcoes.filter((o) => o.tipo === 'patologia')} />
      <Secao titulo="Intervenções" tipo="intervencao" rotulo="intervenção" opcoes={opcoes.filter((o) => o.tipo === 'intervencao')} />
      <Secao titulo="Origens" tipo="origem" rotulo="origem" opcoes={opcoes.filter((o) => o.tipo === 'origem')} />
    </div>
  );
}
