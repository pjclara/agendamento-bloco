'use client';

import { UserMinus } from 'lucide-react';
import { useState } from 'react';
import { removerDaLista } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { ConfirmarDialogo } from '@/components/ui/confirm-dialog';

export default function RemoverDaLista({ propostaId, doente }: { propostaId: number; doente: string }) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        title="Retirar da lista"
        aria-label={`Retirar ${doente} da lista`}
        className="text-destructive hover:text-destructive"
        onClick={() => setAberto(true)}
      >
        <UserMinus />
        <span className="hidden 2xl:inline">Retirar</span>
      </Button>

      <ConfirmarDialogo
        pedido={
          aberto
            ? {
                titulo: 'Retirar da lista de espera',
                descricao: `${doente} deixa de aparecer na lista. O motivo fica no histórico da proposta.`,
                pedeMotivo: true,
                rotulo: 'Retirar',
                destrutivo: true,
                acao: (motivo) => removerDaLista(propostaId, motivo),
              }
            : null
        }
        aoFechar={() => setAberto(false)}
      />
    </>
  );
}
