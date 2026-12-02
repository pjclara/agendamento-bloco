'use client';

import { useRef, useState } from 'react';
import FormProposta from './FormProposta';

/** Botão que abre o registo de uma proposta numa janela (modal). */
export default function NovaPropostaModal({
  blocoId,
  origens,
  prioridades,
  opcoes,
  aoCriar,
}: {
  blocoId: number;
  origens: string[];
  prioridades: { id: number; nome: string }[];
  opcoes: { patologias: string[]; intervencoes: string[]; origens: string[] };
  aoCriar?: (propostaId: number) => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [n, setN] = useState(0);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        className="rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
      >
        + Adicionar proposta
      </button>

      <dialog ref={dialogo} className="m-auto w-full max-w-2xl rounded border border-gray-200 p-0 backdrop:bg-black/30">
        <div className="flex items-center justify-between px-4 pt-3">
          <h2 className="font-semibold">Nova proposta cirúrgica</h2>
          <button type="button" aria-label="Fechar" className="text-gray-500 hover:text-gray-900" onClick={() => dialogo.current?.close()}>
            ×
          </button>
        </div>
        <FormProposta
          key={n}
          blocoId={blocoId}
          origens={origens}
          prioridades={prioridades}
          opcoes={opcoes}
          onCriada={(id) => {
            dialogo.current?.close();
            setN((x) => x + 1);
            aoCriar?.(id);
          }}
        />
      </dialog>
    </>
  );
}
