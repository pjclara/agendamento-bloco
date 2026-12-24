'use client';

import { LoaderCircle, Pencil } from 'lucide-react';
import { startTransition, useActionState, useId, useState } from 'react';
import { editarProposta } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import InputDitado from './InputDitado';
import MultiSelecao from './MultiSelecao';
import { useToastEstado } from './Toast';

export type DadosProposta = {
  id: number;
  doente: string;
  processo: string;
  origem: string;
  patologia: string;
  intervencao: string;
  prioridadeId: number;
  duracaoEstimadaMin: number | null;
  notas: string | null;
  dataLimite: string | null;
  cirurgiaoId: number;
  ajudanteId: number | null;
};

export default function EditarProposta({
  p,
  equipa,
  origens,
  prioridades,
  opcoes,
  comTexto = false,
}: {
  p: DadosProposta;
  equipa: { id: number; nome: string }[];
  origens: string[];
  prioridades: { id: number; nome: string }[];
  opcoes: { patologias: string[]; intervencoes: string[]; origens: string[] };
  /** mostra sempre o texto do botão, e não só em ecrãs muito largos */
  comTexto?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const listaOrigens = useId();
  const [origem, setOrigem] = useState(p.origem);
  const [estado, acao, aEnviar] = useActionState(async (anterior: Awaited<ReturnType<typeof editarProposta>>, f: FormData) => {
    const r = await editarProposta(anterior, f);

    if (!r?.erro) {
      setAberto(false);
    }

    return r;
  }, undefined);

  useToastEstado(estado);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" title="Editar proposta" aria-label={`Editar proposta de ${p.doente}`}>
          <Pencil />
          <span className={comTexto ? undefined : 'hidden 2xl:inline'}>Editar</span>
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar proposta</DialogTitle>
          <DialogDescription>{p.doente}</DialogDescription>
        </DialogHeader>

        {aberto && (
          <form
            onSubmit={(e) => {
              // à mão, e não por action={…}, para o React não limpar os campos quando há um erro
              e.preventDefault();
              const dados = new FormData(e.currentTarget);
              startTransition(() => acao(dados));
            }}
            className="grid gap-4 p-5 pt-3 sm:grid-cols-2"
          >
            <input type="hidden" name="id" value={p.id} />

            <Field rotulo="Nome do doente">
              <InputDitado modo="nome" name="nome" required autoComplete="off" defaultValue={p.doente} />
            </Field>
            <Field rotulo="N.º de processo">
              <InputDitado modo="numero" name="numero_processo" required autoComplete="off" defaultValue={p.processo} />
            </Field>
            <p className="-mt-2 text-xs text-muted-foreground sm:col-span-2">O nome e o n.º de processo são corrigidos em todos os registos deste doente.</p>

            <Field rotulo="Origem">
              <Input name="origem" required value={origem} onChange={(e) => setOrigem(e.target.value)} list={listaOrigens} placeholder="Escolher ou escrever uma nova…" />
              <datalist id={listaOrigens}>
                {opcoes.origens.concat(origens.filter((o) => !opcoes.origens.includes(o))).map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            </Field>
            <Field rotulo="Prioridade">
              <Select name="prioridade_id" defaultValue={p.prioridadeId} className="w-full">
                {prioridades.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome}
                  </option>
                ))}
              </Select>
            </Field>

            <div className="sm:col-span-2">
              <MultiSelecao nome="patologia" rotulo="Patologias" opcoes={opcoes.patologias} inicial={p.patologia.split('; ')} />
            </div>
            <div className="sm:col-span-2">
              <MultiSelecao nome="intervencao" rotulo="Intervenções propostas" opcoes={opcoes.intervencoes} inicial={p.intervencao.split('; ')} />
            </div>

            <Field rotulo="Duração estimada (min)">
              <Input name="duracao_estimada_min" type="number" min={15} step={15} defaultValue={p.duracaoEstimadaMin ?? 60} />
            </Field>

            <Field rotulo="Cirurgião">
              <Select name="cirurgiao_id" required defaultValue={p.cirurgiaoId} className="w-full">
                {equipa.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome}
                  </option>
                ))}
              </Select>
            </Field>
            <Field rotulo="Ajudante">
              <Select name="ajudante_id" defaultValue={p.ajudanteId ?? ''} className="w-full">
                <option value="">—</option>
                {equipa.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome}
                  </option>
                ))}
              </Select>
            </Field>

            {origem.trim().toLowerCase() === 'sigic' && (
              <Field rotulo="Limite do SIGIC" dica="Data limite para operar este doente.">
                <Input name="data_limite" type="date" defaultValue={p.dataLimite ?? ''} />
              </Field>
            )}
            <Field rotulo="Notas" className="sm:col-span-2">
              <Textarea name="notas" defaultValue={p.notas ?? ''} placeholder="Observações sobre esta proposta (opcional)" />
            </Field>

            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setAberto(false)}>
                Cancelar
              </Button>
              <Button disabled={aEnviar}>
                {aEnviar && <LoaderCircle className="animate-spin" />}
                Guardar
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
