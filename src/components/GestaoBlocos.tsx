'use client';

import { Building2, LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { apagarBloco, criarBloco, editarBloco } from '@/app/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmarDialogo, type PedidoConfirmacao } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { useAcaoForm } from './useAcaoForm';

type Bloco = { id: number; nome: string; instituicao: string; propostas: number; sessoes: number; utilizadores: number; horarios: number };
type Dialogo = { tipo: 'novo' } | { tipo: 'editar'; id: number } | null;

function FormBloco({ b, aoConcluir }: { b?: Bloco; aoConcluir: () => void }) {
  const [enviar, aEnviar] = useAcaoForm(b ? editarBloco : criarBloco, aoConcluir);

  return (
    <form action={enviar} className="grid gap-4 p-5 pt-3">
      {b && <input type="hidden" name="id" value={b.id} />}
      <Field rotulo="Nome do bloco">
        <Input name="nome" defaultValue={b?.nome} required autoComplete="off" />
      </Field>
      <Field rotulo="Instituição">
        <Input name="instituicao" defaultValue={b?.instituicao} required autoComplete="off" />
      </Field>
      <div className="flex justify-end">
        <Button disabled={aEnviar}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          {b ? 'Guardar' : 'Criar bloco'}
        </Button>
      </div>
    </form>
  );
}

export default function GestaoBlocos({ blocos }: { blocos: Bloco[] }) {
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [pedido, setPedido] = useState<PedidoConfirmacao | null>(null);
  const fechar = () => setDialogo(null);
  const alvo = dialogo?.tipo === 'editar' ? blocos.find((b) => b.id === dialogo.id) : undefined;

  return (
    <>
      <PageHeader titulo="Blocos" descricao="Blocos operatórios e instituições a que pertencem.">
        <Button onClick={() => setDialogo({ tipo: 'novo' })}>
          <Plus />
          Novo bloco
        </Button>
      </PageHeader>

      {blocos.length === 0 ? (
        <EmptyState icon={Building2} titulo="Ainda não há blocos" descricao="Crie o primeiro bloco para poder atribuir utilizadores e sessões.">
          <Button onClick={() => setDialogo({ tipo: 'novo' })}>
            <Plus />
            Novo bloco
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {blocos.map((b) => {
            const vazio = b.propostas === 0 && b.sessoes === 0;

            return (
              <Card key={b.id} className="flex flex-col gap-4 p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                    <Building2 className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">{b.nome}</h2>
                    <p className="truncate text-sm text-muted-foreground">{b.instituicao}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="muted">{b.propostas} propostas</Badge>
                  <Badge variant="muted">{b.sessoes} sessões</Badge>
                  <Badge variant="muted">{b.utilizadores} utilizadores</Badge>
                  <Badge variant="muted">{b.horarios} horários</Badge>
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3">
                  <Button variant="outline" size="sm" onClick={() => setDialogo({ tipo: 'editar', id: b.id })}>
                    <Pencil />
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!vazio}
                    title={vazio ? 'Apagar bloco' : 'Só se apagam blocos sem propostas nem sessões'}
                    className="text-destructive hover:text-destructive"
                    onClick={() =>
                      setPedido({
                        titulo: 'Apagar bloco',
                        descricao: `Apagar “${b.nome}”? Saem também ${b.utilizadores} acesso(s) de utilizadores e ${b.horarios} horário(s). Não se desfaz.`,
                        rotulo: 'Apagar bloco',
                        destrutivo: true,
                        acao: () => apagarBloco(b.id),
                      })
                    }
                  >
                    <Trash2 />
                    Apagar
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={!!dialogo} onOpenChange={(a) => !a && fechar()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{dialogo?.tipo === 'editar' ? 'Editar bloco' : 'Novo bloco'}</DialogTitle>
            <DialogDescription>{alvo ? alvo.nome : 'Nome e instituição do bloco.'}</DialogDescription>
          </DialogHeader>
          {dialogo?.tipo === 'novo' && <FormBloco aoConcluir={fechar} />}
          {dialogo?.tipo === 'editar' && alvo && <FormBloco key={alvo.id} b={alvo} aoConcluir={fechar} />}
        </DialogContent>
      </Dialog>

      <ConfirmarDialogo pedido={pedido} aoFechar={() => setPedido(null)} />
    </>
  );
}
