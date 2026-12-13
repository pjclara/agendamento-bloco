'use client';

import { LoaderCircle } from 'lucide-react';
import { useState, useTransition } from 'react';
import { cancelarMarcacao } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { mostrarResultado } from './Toast';

function Formulario({ id, aoFechar }: { id: number; aoFechar: () => void }) {
  const [motivo, setMotivo] = useState('');
  const [voltaLista, setVoltaLista] = useState(true);
  const [aEnviar, iniciar] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await cancelarMarcacao(id, motivo.trim(), voltaLista);
          mostrarResultado(r);

          if (!r?.erro) aoFechar();
        });
      }}
    >
      <div className="space-y-4 px-5 pb-1 pt-2">
        <Input autoFocus required value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Causa do cancelamento" aria-label="Causa do cancelamento" />

        <fieldset className="space-y-2 text-sm">
          <legend className="mb-1 font-medium">O doente volta para a lista de espera?</legend>
          <label className="flex items-center gap-2">
            <input type="radio" name="volta" checked={voltaLista} onChange={() => setVoltaLista(true)} />
            Sim, volta para a lista de espera
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="volta" checked={!voltaLista} onChange={() => setVoltaLista(false)} />
            Não, sai da lista de espera
          </label>
        </fieldset>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={aoFechar}>
          Voltar
        </Button>
        <Button type="submit" variant="destructive" disabled={aEnviar || !motivo.trim()}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          Cancelar marcação
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Cancela a marcação, grava a causa e pergunta se o doente volta para a lista de espera. */
export default function CancelarMarcacao({ alvo, aoFechar }: { alvo: { id: number; doente: string } | null; aoFechar: () => void }) {
  return (
    <Dialog open={!!alvo} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Cancelar marcação</DialogTitle>
          <DialogDescription>{alvo?.doente} · o cirurgião é avisado do cancelamento.</DialogDescription>
        </DialogHeader>
        {alvo && <Formulario key={alvo.id} id={alvo.id} aoFechar={aoFechar} />}
      </DialogContent>
    </Dialog>
  );
}
