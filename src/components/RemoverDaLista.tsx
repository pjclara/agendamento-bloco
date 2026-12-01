'use client';

import { useState, useTransition } from 'react';
import { removerDaLista } from '@/app/actions';

export default function RemoverDaLista({ propostaId, doente }: { propostaId: number; doente: string }) {
  const [erro, setErro] = useState<string | null>(null);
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
            setErro(r?.erro ?? null);
          });
        }}
      >
        Retirar
      </button>
      {erro && <div className="text-xs text-red-600 max-w-48 whitespace-normal">{erro}</div>}
    </>
  );
}
