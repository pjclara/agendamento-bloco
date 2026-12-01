'use client';

import { useId, useState } from 'react';

/** Escolha múltipla com sugestões do catálogo e possibilidade de acrescentar valores novos. */
export default function MultiSelecao({ nome, rotulo, opcoes, inicial = [] }: { nome: string; rotulo: string; opcoes: string[]; inicial?: string[] }) {
  const [escolhidas, setEscolhidas] = useState<string[]>(inicial);
  const [texto, setTexto] = useState('');
  const lista = useId();

  const acrescentar = (valor: string) => {
    const v = valor.replaceAll(';', ',').trim();

    if (v && !escolhidas.some((e) => e.toLowerCase() === v.toLowerCase())) {
      // Usa a grafia do catálogo se já existir (ignorando maiúsculas).
      setEscolhidas([...escolhidas, opcoes.find((o) => o.toLowerCase() === v.toLowerCase()) ?? v]);
    }

    setTexto('');
  };

  const disponiveis = opcoes.filter((o) => !escolhidas.includes(o));

  return (
    <div className="text-sm">
      <span className="block mb-1 text-gray-700">{rotulo}</span>

      {escolhidas.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 mb-2">
          {escolhidas.map((e) => (
            <li key={e} className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-900 px-2 py-0.5">
              {e}
              <input type="hidden" name={nome} value={e} />
              <button
                type="button"
                aria-label={`Remover ${e}`}
                className="text-indigo-500 hover:text-red-600"
                onClick={() => setEscolhidas(escolhidas.filter((x) => x !== e))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              acrescentar(texto);
            }
          }}
          list={lista}
          placeholder="Escolher da lista ou escrever uma nova…"
          required={escolhidas.length === 0}
          className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
        />
        <datalist id={lista}>
          {disponiveis.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
        <button type="button" onClick={() => acrescentar(texto)} className="rounded border border-gray-300 px-3 py-1.5 hover:bg-gray-50 whitespace-nowrap">
          Adicionar
        </button>
      </div>
    </div>
  );
}
