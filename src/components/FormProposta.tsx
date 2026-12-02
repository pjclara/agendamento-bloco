'use client';

import { LoaderCircle } from 'lucide-react';
import { useActionState, useEffect, useId, useState } from 'react';
import { criarProposta } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import MultiSelecao from './MultiSelecao';
import { useToastEstado } from './Toast';

export type SessaoAberta = { id: number; data: string; inicio: string; fim: string; cirurgiao: string; livreMin: number };

export default function FormProposta({
  blocoId,
  agendar = false,
  onCriada,
  equipa,
  meuId,
  sessoes,
  origens,
  prioridades,
  opcoes,
}: {
  blocoId: number;
  agendar?: boolean;
  /** se definido, o formulário está numa janela e não muda de página ao registar */
  onCriada?: (propostaId: number) => void;
  equipa: { id: number; nome: string }[];
  /** utilizador com sessão iniciada: cirurgião por omissão */
  meuId: number;
  /** sessões abertas, para agendar logo */
  sessoes: SessaoAberta[];
  origens: string[];
  prioridades: { id: number; nome: string }[];
  opcoes: { patologias: string[]; intervencoes: string[]; origens: string[] };
}) {
  const [estado, acao, aEnviar] = useActionState(criarProposta, undefined);
  useToastEstado(estado);
  const listaOrigens = useId();
  const [origem, setOrigem] = useState('');

  useEffect(() => {
    if (estado?.id && onCriada) {
      onCriada(estado.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  return (
    <form action={acao} className={'grid gap-4 sm:grid-cols-2 ' + (onCriada ? 'p-5 pt-3' : 'max-w-2xl rounded-xl border bg-card p-5 shadow-sm')}>
      <input type="hidden" name="bloco_id" value={blocoId} />
      {agendar && <input type="hidden" name="agendar" value="1" />}
      {onCriada && <input type="hidden" name="modal" value="1" />}

      <Field rotulo="Nome do doente">
        <Input name="nome" required autoComplete="off" />
      </Field>
      <Field rotulo="N.º de processo">
        <Input name="numero_processo" required autoComplete="off" />
      </Field>
      <Field rotulo="Origem">
        <Input name="origem" required list={listaOrigens} value={origem} onChange={(e) => setOrigem(e.target.value)} placeholder="Escolher ou escrever uma nova…" />
        <datalist id={listaOrigens}>
          {origens.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      </Field>
      <Field rotulo="Prioridade">
        <Select name="prioridade_id" required defaultValue={prioridades.at(-1)?.id} className="w-full">
          {prioridades.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </Select>
      </Field>

      <div className="sm:col-span-2">
        <MultiSelecao nome="patologia" rotulo="Patologias" opcoes={opcoes.patologias} />
      </div>
      <div className="sm:col-span-2">
        <MultiSelecao nome="intervencao" rotulo="Intervenções propostas" opcoes={opcoes.intervencoes} />
      </div>

      <Field rotulo="Regime">
        <Select name="regime" className="w-full">
          <option value="ambulatorio">Ambulatório</option>
          <option value="internado">Internado</option>
        </Select>
      </Field>
      <Field rotulo="Duração estimada (min)">
        <Input name="duracao_estimada_min" type="number" min={15} step={15} defaultValue={60} />
      </Field>

      <Field rotulo="Cirurgião">
        <Select name="cirurgiao_id" required defaultValue={equipa.some((p) => p.id === meuId) ? meuId : equipa[0]?.id} className="w-full">
          {equipa.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </Select>
      </Field>
      <Field rotulo="Ajudante">
        <Select name="ajudante_id" defaultValue="" className="w-full">
          <option value="">—</option>
          {equipa.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </Select>
      </Field>

      <Field rotulo="Agendar logo (opcional)" dica="Já se sabe para quando? Escolha a sessão e o doente fica marcado com esta equipa, sem passar pelas Sessões." className="sm:col-span-2">
        <Select name="sessao_id" defaultValue="" className="w-full">
          <option value="">Só registar na lista de espera</option>
          {sessoes.map((s) => (
            <option key={s.id} value={s.id}>
              {new Date(s.data + 'T12:00:00').toLocaleDateString('pt-PT', { weekday: 'short', day: '2-digit', month: '2-digit' })} · {s.inicio}–{s.fim} · {s.cirurgiao} · {s.livreMin} min livres
            </option>
          ))}
        </Select>
      </Field>

      {origem.trim().toLowerCase() === 'sigic' && (
        <Field rotulo="Limite do SIGIC" dica="Data limite para operar este doente.">
          <Input name="data_limite" type="date" />
        </Field>
      )}
      <Field rotulo="Notas" className="sm:col-span-2">
        <Textarea name="notas" placeholder="Observações sobre esta proposta (opcional)" />
      </Field>

      <div className="flex justify-end sm:col-span-2">
        <Button disabled={aEnviar}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          {agendar ? 'Registar e escolher o dia' : 'Registar em lista'}
        </Button>
      </div>
    </form>
  );
}
