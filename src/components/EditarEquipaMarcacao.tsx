'use client';

import { LoaderCircle } from 'lucide-react';
import { alterarEquipaMarcacao } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import type { SessaoMapa } from '@/lib/consultas';
import { useAcaoForm } from './useAcaoForm';

export type AlvoEquipa = { sessao: SessaoMapa; agendamento: SessaoMapa['agendamentos'][number] };

function Formulario({ alvo, equipa, aoFechar }: { alvo: AlvoEquipa; equipa: { id: number; nome: string }[]; aoFechar: () => void }) {
  const [enviar, aEnviar] = useAcaoForm(alterarEquipaMarcacao, aoFechar);
  const { sessao, agendamento: a } = alvo;

  return (
    <form action={enviar} className="grid gap-4 p-5 pt-3 sm:grid-cols-2">
      <input type="hidden" name="id" value={a.id} />
      <Field rotulo="Cirurgião deste doente">
        <Select name="cirurgiao_id" defaultValue={a.cirurgiaoId ?? ''} className="w-full">
          <option value="">Da sessão ({sessao.cirurgiao})</option>
          {equipa.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </Select>
      </Field>
      <Field rotulo="Ajudante deste doente">
        <Select name="ajudante_id" defaultValue={a.ajudanteId ?? ''} className="w-full">
          <option value="">{sessao.ajudante ? `Da sessão (${sessao.ajudante})` : 'Da sessão (sem ajudante)'}</option>
          {equipa.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </Select>
      </Field>
      <p className="text-xs text-muted-foreground sm:col-span-2">O anestesista é o da sessão. Aqui só se muda a equipa cirúrgica deste doente.</p>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="outline" onClick={aoFechar}>
          Cancelar
        </Button>
        <Button disabled={aEnviar}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          Guardar
        </Button>
      </div>
    </form>
  );
}

/** Janela para mudar o cirurgião e o ajudante de um doente já marcado. */
export default function EditarEquipaMarcacao({ alvo, equipa, aoFechar }: { alvo: AlvoEquipa | null; equipa: { id: number; nome: string }[]; aoFechar: () => void }) {
  return (
    <Dialog open={!!alvo} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Equipa do doente</DialogTitle>
          <DialogDescription>{alvo?.agendamento.doente}</DialogDescription>
        </DialogHeader>
        {alvo && <Formulario key={alvo.agendamento.id} alvo={alvo} equipa={equipa} aoFechar={aoFechar} />}
      </DialogContent>
    </Dialog>
  );
}
