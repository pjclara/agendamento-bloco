'use client';

import { LoaderCircle } from 'lucide-react';
import { registarCirurgia } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import type { SessaoMapa } from '@/lib/consultas';
import type { AlvoEquipa } from './EditarEquipaMarcacao';
import MultiSelecao from './MultiSelecao';
import { useAcaoForm } from './useAcaoForm';

type Pessoa = { id: number; nome: string };

function Formulario({ alvo, equipa, anestesistas, intervencoes, aoFechar }: { alvo: AlvoEquipa; equipa: Pessoa[]; anestesistas: Pessoa[]; intervencoes: string[]; aoFechar: () => void }) {
  const [enviar, aEnviar] = useAcaoForm(registarCirurgia, aoFechar);
  const { sessao, agendamento: a } = alvo;

  const pessoa = (nome: string, rotulo: string, valor: number | null, obrigatorio: boolean, lista: Pessoa[] = equipa) => (
    <Field rotulo={rotulo}>
      <Select name={nome} required={obrigatorio} defaultValue={valor ?? ''} className="w-full">
        {!obrigatorio && <option value="">—</option>}
        {lista.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </Select>
    </Field>
  );

  return (
    <form action={enviar} className="grid gap-4 p-5 pt-3 sm:grid-cols-3">
      <input type="hidden" name="id" value={a.id} />

      <div className="sm:col-span-3">
        <MultiSelecao nome="intervencao" rotulo="Intervenção realizada" opcoes={intervencoes} inicial={a.proposta.intervencao.split('; ')} />
      </div>

      {pessoa('cirurgiao_id', 'Cirurgião', a.corId, true)}
      {pessoa('ajudante_id', 'Ajudante', a.ajudanteEfetivoId, false)}
      {pessoa('anestesista_id', 'Anestesista', sessao.anestesistaId, false, anestesistas)}

      <p className="text-xs text-muted-foreground sm:col-span-3">Confirme o que realmente aconteceu. Ao registar, o doente sai da lista de espera e passa para a página “Operados”.</p>

      <div className="flex justify-end gap-2 sm:col-span-3">
        <Button type="button" variant="outline" onClick={aoFechar}>
          Cancelar
        </Button>
        <Button disabled={aEnviar}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          Confirmar cirurgia
        </Button>
      </div>
    </form>
  );
}

/** Janela para confirmar que o doente foi operado, com a equipa e a intervenção realizadas. */
export default function RegistarCirurgia({
  alvo,
  equipa,
  anestesistas,
  intervencoes,
  aoFechar,
}: {
  alvo: { sessao: SessaoMapa; agendamento: SessaoMapa['agendamentos'][number] } | null;
  equipa: Pessoa[];
  anestesistas: Pessoa[];
  intervencoes: string[];
  aoFechar: () => void;
}) {
  return (
    <Dialog open={!!alvo} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Confirmar cirurgia</DialogTitle>
          <DialogDescription>
            {alvo?.agendamento.doente} · sessão de {alvo?.sessao.data}
          </DialogDescription>
        </DialogHeader>
        {alvo && <Formulario key={alvo.agendamento.id} alvo={alvo} equipa={equipa} anestesistas={anestesistas} intervencoes={intervencoes} aoFechar={aoFechar} />}
      </DialogContent>
    </Dialog>
  );
}
