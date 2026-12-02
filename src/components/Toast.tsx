'use client';

import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';
import type { Resultado } from '@/app/actions';

type Tipo = 'ok' | 'erro';
type Item = { id: number; tipo: Tipo; texto: string };

let itens: Item[] = [];
let seq = 0;
const ouvintes = new Set<() => void>();
const emitir = () => ouvintes.forEach((o) => o());

function remover(id: number) {
  itens = itens.filter((i) => i.id !== id);
  emitir();
}

function mostrar(tipo: Tipo, texto: string) {
  const id = ++seq;
  itens = [...itens.slice(-4), { id, tipo, texto }];
  emitir();
  setTimeout(() => remover(id), tipo === 'erro' ? 7000 : 4000);
}

export const toast = {
  ok: (texto: string) => mostrar('ok', texto),
  erro: (texto: string) => mostrar('erro', texto),
};

/** Mostra um toast sempre que o resultado de uma ação (useActionState) muda. */
export function useToastEstado(estado: Resultado) {
  useEffect(() => {
    if (estado?.erro) toast.erro(estado.erro);
    else if (estado?.info) toast.ok(estado.info);
  }, [estado]);
}

/** Mostra o resultado de uma ação chamada à mão. */
export function mostrarResultado(r: Resultado) {
  if (r?.erro) toast.erro(r.erro);
  else if (r?.info) toast.ok(r.info);
}

const subscrever = (f: () => void) => {
  ouvintes.add(f);

  return () => {
    ouvintes.delete(f);
  };
};

export default function Toaster() {
  const lista = useSyncExternalStore(subscrever, () => itens, () => itens);

  return (
    <div aria-live="polite" className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {lista.map((i) => (
        <div
          key={i.id}
          role={i.tipo === 'erro' ? 'alert' : 'status'}
          className="animar-entrada flex items-start gap-2.5 rounded-lg border bg-popover px-3 py-2.5 text-sm text-popover-foreground shadow-lg"
        >
          {i.tipo === 'erro' ? <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" /> : <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" />}
          <span className="flex-1">{i.texto}</span>
          <button type="button" aria-label="Fechar" className="text-muted-foreground hover:text-foreground" onClick={() => remover(i.id)}>
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
