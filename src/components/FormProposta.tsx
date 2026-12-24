'use client';

import { LoaderCircle, TriangleAlert } from 'lucide-react';
import { startTransition, useActionState, useEffect, useId, useRef, useState } from 'react';
import { criarProposta } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import InputDitado from './InputDitado';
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
  const formulario = useRef<HTMLFormElement>(null);
  const existente = estado?.doenteExistente;

  // Envia à mão, e não por action={…}, para o React não limpar os campos quando há um erro.
  const enviar = (doenteConfirmadoId?: number) => {
    const form = formulario.current;

    if (aEnviar || !form?.reportValidity()) return;

    const dados = new FormData(form);

    if (doenteConfirmadoId) dados.set('doente_confirmado_id', String(doenteConfirmadoId));

    startTransition(() => acao(dados));
  };

  useEffect(() => {
    if (estado?.id && onCriada) {
      onCriada(estado.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  return (
    <form
      ref={formulario}
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
      className={'grid gap-4 sm:grid-cols-2 ' + (onCriada ? 'p-5 pt-3' : 'max-w-2xl rounded-xl border bg-card p-5 shadow-sm')}
    >
      <input type="hidden" name="bloco_id" value={blocoId} />
      {agendar && <input type="hidden" name="agendar" value="1" />}
      {onCriada && <input type="hidden" name="modal" value="1" />}

      <Field rotulo="Nome do doente">
        <InputDitado modo="nome" name="nome" required autoComplete="off" />
      </Field>
      <Field rotulo="N.º de processo">
        <InputDitado modo="numero" name="numero_processo" required autoComplete="off" />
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
        <Select name="prioridade_id" required defaultValue={prioridades.find((p) => p.nome === 'Normal')?.id ?? prioridades.at(-1)?.id} className="w-full">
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

      {existente && (
        <div role="alert" className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm sm:col-span-2">
          <p className="flex gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
            <span>
              O processo {existente.numeroProcesso} já está registado em nome de <strong>{existente.nome}</strong>. Se não é este doente, corrija o número e registe de novo. Se é, confirme: a proposta fica com o nome já registado.
            </span>
          </p>
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" disabled={aEnviar} onClick={() => enviar(existente.id)}>
              É o mesmo doente
            </Button>
          </div>
        </div>
      )}

      <div className="flex justify-end sm:col-span-2">
        <Button disabled={aEnviar}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          {agendar ? 'Registar e escolher o dia' : 'Registar em lista'}
        </Button>
      </div>
    </form>
  );
}
