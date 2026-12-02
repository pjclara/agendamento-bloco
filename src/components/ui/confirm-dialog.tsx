'use client';

import { LoaderCircle } from 'lucide-react';
import { useState, useTransition } from 'react';
import type { Resultado } from '@/app/actions';
import { mostrarResultado } from '@/components/Toast';
import { Button } from './button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './dialog';
import { Input } from './input';

export type PedidoConfirmacao = {
  titulo: string;
  descricao?: string;
  /** mostra um campo obrigatório de motivo */
  pedeMotivo?: boolean;
  rotulo: string;
  destrutivo?: boolean;
  acao: (motivo: string) => Promise<Resultado>;
};

/** Diálogo de confirmação (substitui window.confirm / window.prompt). */
export function ConfirmarDialogo({ pedido, aoFechar }: { pedido: PedidoConfirmacao | null; aoFechar: () => void }) {
  const [motivo, setMotivo] = useState('');
  const [aEnviar, iniciar] = useTransition();

  const fechar = () => {
    setMotivo('');
    aoFechar();
  };

  return (
    <Dialog open={!!pedido} onOpenChange={(a) => !a && fechar()}>
      <DialogContent className="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();

            if (!pedido) return;

            iniciar(async () => {
              const r = await pedido.acao(motivo.trim());
              mostrarResultado(r);

              if (!r?.erro) fechar();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>{pedido?.titulo}</DialogTitle>
            {pedido?.descricao ? <DialogDescription>{pedido.descricao}</DialogDescription> : null}
          </DialogHeader>

          {pedido?.pedeMotivo && (
            <div className="px-5 pb-1 pt-2">
              <Input autoFocus required value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo" aria-label="Motivo" />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={fechar}>
              Cancelar
            </Button>
            <Button type="submit" variant={pedido?.destrutivo ? 'destructive' : 'default'} disabled={aEnviar || (!!pedido?.pedeMotivo && !motivo.trim())}>
              {aEnviar && <LoaderCircle className="animate-spin" />}
              {pedido?.rotulo}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
