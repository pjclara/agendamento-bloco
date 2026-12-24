'use client';

import { LoaderCircle } from 'lucide-react';
import { startTransition } from 'react';
import { editarCirurgia } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import InputDitado from './InputDitado';
import MultiSelecao from './MultiSelecao';
import { useAcaoForm } from './useAcaoForm';
import type { LinhaOperado } from './OperadosTabela';

type Pessoa = { id: number; nome: string };

function Formulario({ l, equipa, anestesistas, intervencoes, patologias, aoFechar }: { l: LinhaOperado; equipa: Pessoa[]; anestesistas: Pessoa[]; intervencoes: string[]; patologias: string[]; aoFechar: () => void }) {
  const [enviar, aEnviar] = useAcaoForm(editarCirurgia, aoFechar);

  const pessoa = (nome: string, rotulo: string, valor: number | null, obrigatorio: boolean, lista: Pessoa[]) => (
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
    <form
      onSubmit={(e) => {
        // à mão, e não por action={…}, para o React não limpar os campos quando há um erro
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => enviar(dados));
      }}
      className="grid gap-4 p-5 pt-3 sm:grid-cols-3"
    >
      <input type="hidden" name="id" value={l.id} />

      <Field rotulo="Nome do doente" className="sm:col-span-2">
        <InputDitado modo="nome" name="nome" required autoComplete="off" defaultValue={l.doente} />
      </Field>
      <Field rotulo="N.º de processo">
        <InputDitado modo="numero" name="numero_processo" required autoComplete="off" defaultValue={l.processo} />
      </Field>
      <p className="-mt-2 text-xs text-muted-foreground sm:col-span-3">O nome e o n.º de processo são corrigidos em todos os registos deste doente.</p>

      <div className="sm:col-span-3">
        <MultiSelecao nome="patologia" rotulo="Diagnóstico" opcoes={patologias} inicial={l.patologia.split('; ')} />
      </div>

      <div className="sm:col-span-3">
        <MultiSelecao nome="intervencao" rotulo="Intervenção realizada" opcoes={intervencoes} inicial={l.intervencao.split('; ')} />
      </div>

      {pessoa('cirurgiao_id', 'Cirurgião', l.cirurgiaoId, true, equipa)}
      {pessoa('ajudante_id', 'Ajudante', l.ajudanteId, false, equipa)}
      {pessoa('anestesista_id', 'Anestesista', l.anestesistaId, false, anestesistas)}

      <div className="flex justify-end gap-2 sm:col-span-3">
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

/** Janela para corrigir os dados, a intervenção e a equipa de um doente já operado. */
export default function EditarCirurgia({
  alvo,
  equipa,
  anestesistas,
  intervencoes,
  patologias,
  aoFechar,
}: {
  alvo: LinhaOperado | null;
  equipa: Pessoa[];
  anestesistas: Pessoa[];
  intervencoes: string[];
  patologias: string[];
  aoFechar: () => void;
}) {
  return (
    <Dialog open={!!alvo} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar doente e cirurgia</DialogTitle>
          <DialogDescription>{alvo?.doente}</DialogDescription>
        </DialogHeader>
        {alvo && <Formulario key={alvo.id} l={alvo} equipa={equipa} anestesistas={anestesistas} intervencoes={intervencoes} patologias={patologias} aoFechar={aoFechar} />}
      </DialogContent>
    </Dialog>
  );
}
