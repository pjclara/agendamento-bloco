'use client';

import { LoaderCircle, NotebookPen } from 'lucide-react';
import { useState, useTransition } from 'react';
import { guardarNotas } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { mostrarResultado } from './Toast';

/** Notas do doente marcado: mostra-as e deixa a secretaria acrescentá-las ou alterá-las. */
export default function NotasMarcacao({ id, notas }: { id: number; notas: string | null }) {
  const [aEditar, setAEditar] = useState(false);
  const [texto, setTexto] = useState(notas ?? '');
  const [aEnviar, iniciar] = useTransition();

  if (!aEditar) {
    return (
      <div className="mt-1 flex items-start gap-2 text-xs">
        {notas && <p className="min-w-0 flex-1 whitespace-pre-line">{notas}</p>}
        <Button variant="ghost" size="sm" className="-my-1 h-6 shrink-0 px-1.5 text-xs" onClick={() => setAEditar(true)}>
          <NotebookPen />
          {notas ? 'Editar nota' : 'Acrescentar nota'}
        </Button>
      </div>
    );
  }

  return (
    <form
      className="mt-1 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await guardarNotas(id, texto);
          mostrarResultado(r);

          if (!r?.erro) setAEditar(false);
        });
      }}
    >
      <Textarea autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} placeholder="Notas sobre este doente" aria-label="Notas" />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => { setTexto(notas ?? ''); setAEditar(false); }}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={aEnviar}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          Guardar
        </Button>
      </div>
    </form>
  );
}
