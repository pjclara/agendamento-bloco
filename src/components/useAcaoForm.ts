'use client';

import { useActionState, useEffect } from 'react';
import type { Resultado } from '@/app/actions';
import { useToastEstado } from './Toast';

/** Liga uma ação de formulário aos toasts e chama `aoConcluir` quando corre sem erro. */
export function useAcaoForm(acao: (estado: Resultado, f: FormData) => Promise<Resultado>, aoConcluir?: () => void) {
  const [estado, enviar, aEnviar] = useActionState(acao, undefined);
  useToastEstado(estado);

  useEffect(() => {
    if (estado && !estado.erro) aoConcluir?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  return [enviar, aEnviar] as const;
}
