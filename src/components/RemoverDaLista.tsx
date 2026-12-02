'use client';

import { useTransition } from 'react';
import { removerDaLista } from '@/app/actions';
import { mostrarResultado } from './Toast';

export default function RemoverDaLista({ propostaId, doente }: { propostaId: number; doente: string }) {
  const [aEnviar, iniciar] = useTransition();

  return (
    <>
      <button
        disabled={aEnviar}
        className="text-red-600 hover:underline disabled:opacity-50"
        onClick={() => {
          const motivo = window.prompt(`Motivo para retirar ${doente} da lista de espera:`);

          if (!motivo?.trim()) {
            return;
          }

          iniciar(async () => {
            const r = await removerDaLista(propostaId, motivo);
            mostrarResultado(r);
          });
        }}
      >
        Retirar
      </button>
    </>
  );
}
