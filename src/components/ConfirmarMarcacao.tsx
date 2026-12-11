'use client';

import { LoaderCircle } from 'lucide-react';
import { confirmarMarcacao } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useAcaoForm } from './useAcaoForm';

export const MODOS: Record<string, string> = { telefone: 'Telefone', email: 'Email', mensagem: 'Mensagem' };

/** "10/12/2026 · Telefone", para mostrar como e quando a marcação foi confirmada. */
export function descreveConfirmacao(em: string | null, via: string | null) {
  if (!em) return null;

  const [a, m, d] = em.split('-');

  return `${d}/${m}/${a}${via ? ` · ${MODOS[via] ?? via}` : ''}`;
}

function Formulario({ id, hoje, aoFechar }: { id: number; hoje: string; aoFechar: () => void }) {
  const [enviar, aEnviar] = useAcaoForm(confirmarMarcacao, aoFechar);

  return (
    <form action={enviar} className="grid gap-4 p-5 pt-3 sm:grid-cols-2">
      <input type="hidden" name="id" value={id} />
      <Field rotulo="Data da confirmação">
        <Input type="date" name="data" defaultValue={hoje} max={hoje} required />
      </Field>
      <Field rotulo="Como foi feita">
        <Select name="via" required defaultValue="telefone" className="w-full">
          {Object.entries(MODOS).map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="outline" onClick={aoFechar}>
          Cancelar
        </Button>
        <Button disabled={aEnviar}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          Confirmar
        </Button>
      </div>
    </form>
  );
}

/** Janela para confirmar a marcação com o doente: guarda a data e o meio de contacto. */
export default function ConfirmarMarcacao({ alvo, hoje, aoFechar }: { alvo: { id: number; doente: string } | null; hoje: string; aoFechar: () => void }) {
  return (
    <Dialog open={!!alvo} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Confirmar marcação</DialogTitle>
          <DialogDescription>{alvo?.doente} · registe quando e como o doente foi contactado.</DialogDescription>
        </DialogHeader>
        {alvo && <Formulario key={alvo.id} id={alvo.id} hoje={hoje} aoFechar={aoFechar} />}
      </DialogContent>
    </Dialog>
  );
}
