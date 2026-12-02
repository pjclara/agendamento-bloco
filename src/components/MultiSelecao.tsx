'use client';

import { X } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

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
    <div className="space-y-1.5 text-sm">
      <span className="block font-medium">{rotulo}</span>

      {escolhidas.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {escolhidas.map((e) => (
            <li key={e} className="inline-flex items-center gap-1 rounded-full border border-transparent bg-accent py-0.5 pl-2.5 pr-1 text-accent-foreground">
              {e}
              <input type="hidden" name={nome} value={e} />
              <button
                type="button"
                aria-label={`Remover ${e}`}
                className="grid size-4 place-items-center rounded-full hover:bg-black/10"
                onClick={() => setEscolhidas(escolhidas.filter((x) => x !== e))}
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2">
        <Input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              acrescentar(texto);
            }
          }}
          list={lista}
          aria-label={rotulo}
          placeholder="Escolher da lista ou escrever uma nova…"
          required={escolhidas.length === 0}
        />
        <datalist id={lista}>
          {disponiveis.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
        <Button type="button" variant="outline" onClick={() => acrescentar(texto)}>
          Adicionar
        </Button>
      </div>
    </div>
  );
}
