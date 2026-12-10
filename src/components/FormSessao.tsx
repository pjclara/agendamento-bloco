'use client';

import { LoaderCircle } from 'lucide-react';
import { useActionState, useEffect } from 'react';
import type { Resultado } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useToastEstado } from './Toast';

type Pessoa = { id: number; nome: string };

export type ValoresSessao = { id?: number; data?: string; inicio?: string; fim?: string; cirurgiaoId?: number | null; ajudanteId?: number | null; anestesistaId?: number | null };

/** Formulário de sessão, partilhado pela criação e pela edição. */
export default function FormSessao({
  acao,
  equipa,
  anestesistas,
  valores = {},
  blocoId,
  dataFixa,
  rotulo,
  aoConcluir,
}: {
  acao: (estado: Resultado, f: FormData) => Promise<Resultado>;
  equipa: Pessoa[];
  anestesistas: Pessoa[];
  valores?: ValoresSessao;
  blocoId?: number;
  /** sessões de horário não mudam de data */
  dataFixa?: boolean;
  rotulo: string;
  aoConcluir: () => void;
}) {
  const [estado, enviar, aEnviar] = useActionState(acao, undefined);
  useToastEstado(estado);

  useEffect(() => {
    if (estado && !estado.erro) aoConcluir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  const pessoa = (nome: string, titulo: string, valor: number | null | undefined, obrigatorio: boolean, lista: Pessoa[] = equipa) => (
    <Field rotulo={titulo}>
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
      {blocoId && <input type="hidden" name="bloco_id" value={blocoId} />}
      {valores.id && <input type="hidden" name="id" value={valores.id} />}

      <Field rotulo="Data" dica={dataFixa ? 'Sessão de horário: a data não muda.' : undefined} className="sm:col-span-3">
        {dataFixa ? (
          <>
            <input type="hidden" name="data" value={valores.data} />
            <Input value={valores.data} disabled readOnly />
          </>
        ) : (
          <Input type="date" name="data" defaultValue={valores.data} required />
        )}
      </Field>
      <Field rotulo="Início">
        <Input type="time" name="inicio" defaultValue={valores.inicio} required />
      </Field>
      <Field rotulo="Fim">
        <Input type="time" name="fim" defaultValue={valores.fim} required />
      </Field>
      <div className="hidden sm:block" />
      {pessoa('cirurgiao_id', 'Cirurgião', valores.cirurgiaoId, true)}
      {pessoa('ajudante_id', 'Ajudante', valores.ajudanteId, false)}
      {pessoa('anestesista_id', 'Anestesista', valores.anestesistaId, false, anestesistas)}

      <div className="sm:col-span-3 flex justify-end">
        <Button disabled={aEnviar}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          {rotulo}
        </Button>
      </div>
    </form>
  );
}
