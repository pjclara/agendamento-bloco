'use client';

import { CalendarClock, CalendarPlus, LoaderCircle, Plus, Power, Trash2 } from 'lucide-react';
import { useState, useTransition } from 'react';
import { ativarHorario, criarHorario, gerarSessoes, removerHorario } from '@/app/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmarDialogo, type PedidoConfirmacao } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/cn';
import { mostrarResultado } from './Toast';
import { useAcaoForm } from './useAcaoForm';

type Pessoa = { id: number; nome: string };
type Horario = {
  id: number;
  diaSemana: number;
  inicio: string;
  fim: string;
  ativo: boolean;
  cirurgiao: string;
  ajudante: string | null;
  anestesista: string | null;
};

const DIAS = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

function FormHorario({ blocoId, equipa, anestesistas, aoConcluir }: { blocoId: number; equipa: Pessoa[]; anestesistas: Pessoa[]; aoConcluir: () => void }) {
  const [enviar, aEnviar] = useAcaoForm(criarHorario, aoConcluir);

  const pessoa = (nome: string, rotulo: string, obrigatorio: boolean, lista: Pessoa[] = equipa) => (
    <Field rotulo={rotulo}>
      <Select name={nome} required={obrigatorio} className="w-full">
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
      <input type="hidden" name="bloco_id" value={blocoId} />
      <Field rotulo="Dia da semana">
        <Select name="dia_semana" className="w-full">
          {DIAS.slice(1, 6).map((d, i) => (
            <option key={d} value={i + 1}>
              {d}
            </option>
          ))}
        </Select>
      </Field>
      <Field rotulo="Início">
        <Input type="time" name="inicio" required defaultValue="08:00" />
      </Field>
      <Field rotulo="Fim">
        <Input type="time" name="fim" required defaultValue="14:00" />
      </Field>
      {pessoa('cirurgiao_id', 'Cirurgião', true)}
      {pessoa('ajudante_id', 'Ajudante', false)}
      {pessoa('anestesista_id', 'Anestesista', false, anestesistas)}
      <div className="flex justify-end sm:col-span-3">
        <Button disabled={aEnviar}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          Adicionar horário
        </Button>
      </div>
    </form>
  );
}

export default function Horarios({ blocoId, nomeBloco, horarios, equipa, anestesistas }: { blocoId: number; nomeBloco: string; horarios: Horario[]; equipa: Pessoa[]; anestesistas: Pessoa[] }) {
  const [novo, setNovo] = useState(false);
  const [pedido, setPedido] = useState<PedidoConfirmacao | null>(null);
  const [ocupado, iniciar] = useTransition();
  const [de, setDe] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [semanas, setSemanas] = useState(8);

  return (
    <>
      <PageHeader titulo="Horários semanais" descricao={`${nomeBloco} · modelos que geram as sessões de cada semana.`}>
        <Button onClick={() => setNovo(true)}>
          <Plus />
          Novo horário
        </Button>
      </PageHeader>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarPlus className="size-4 text-primary" />
            Gerar sessões
          </CardTitle>
          <p className="text-sm text-muted-foreground">Cria as sessões dos horários ativos. Corre também automaticamente à segunda-feira (próximas 8 semanas).</p>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <Field rotulo="A partir de">
            <Input type="date" value={de} onChange={(e) => setDe(e.target.value)} className="w-44" />
          </Field>
          <Field rotulo="Semanas">
            <Input type="number" min={1} max={52} value={semanas} onChange={(e) => setSemanas(Number(e.target.value))} className="w-24" />
          </Field>
          <Button disabled={ocupado || !de} onClick={() => iniciar(async () => mostrarResultado(await gerarSessoes(blocoId, de, semanas)))}>
            {ocupado && <LoaderCircle className="animate-spin" />}
            Gerar sessões
          </Button>
        </CardContent>
      </Card>

      {horarios.length === 0 ? (
        <EmptyState icon={CalendarClock} titulo="Ainda sem horários semanais" descricao="Crie um horário para gerar as sessões automaticamente.">
          <Button onClick={() => setNovo(true)}>
            <Plus />
            Novo horário
          </Button>
        </EmptyState>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Dia</th>
                  <th className="px-4 py-2.5">Horário</th>
                  <th className="px-4 py-2.5">Cirurgião</th>
                  <th className="px-4 py-2.5">Ajudante</th>
                  <th className="px-4 py-2.5">Anestesista</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {horarios.map((h) => (
                  <tr key={h.id} className={cn('transition-colors hover:bg-muted/40', !h.ativo && 'text-muted-foreground')}>
                    <td className="px-4 py-3 font-medium">{DIAS[h.diaSemana]}</td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                      {h.inicio}–{h.fim}
                    </td>
                    <td className="px-4 py-3">{h.cirurgiao}</td>
                    <td className="px-4 py-3">{h.ajudante ?? '—'}</td>
                    <td className="px-4 py-3">{h.anestesista ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant={h.ativo ? 'success' : 'muted'}>{h.ativo ? 'Ativo' : 'Inativo'}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={async () => mostrarResultado(await ativarHorario(h.id, !h.ativo))}>
                          <Power />
                          {h.ativo ? 'Desativar' : 'Ativar'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() =>
                            setPedido({
                              titulo: 'Apagar horário',
                              descricao: 'As sessões já geradas mantêm-se e passam a poder ser editadas e apagadas.',
                              rotulo: 'Apagar horário',
                              destrutivo: true,
                              acao: () => removerHorario(h.id),
                            })
                          }
                        >
                          <Trash2 />
                          Apagar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Dialog open={novo} onOpenChange={setNovo}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Novo horário semanal</DialogTitle>
            <DialogDescription>Repete-se todas as semanas, no dia e hora escolhidos.</DialogDescription>
          </DialogHeader>
          {novo && <FormHorario blocoId={blocoId} equipa={equipa} anestesistas={anestesistas}aoConcluir={() => setNovo(false)} />}
        </DialogContent>
      </Dialog>

      <ConfirmarDialogo pedido={pedido} aoFechar={() => setPedido(null)} />
    </>
  );
}
