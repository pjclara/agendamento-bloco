'use client';

import { Archive, ChevronLeft, ChevronRight, History, LoaderCircle, RotateCcw, Save, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { apagarVersao, guardarVersao, restaurarVersao } from '@/app/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmarDialogo, type PedidoConfirmacao } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import type { LinhaRegisto } from '@/lib/registo';
import type { VersaoLinha } from '@/lib/versoes';
import { useAcaoForm } from './useAcaoForm';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const ACAO: Record<string, string> = {
  marcar: 'Marcação',
  mover: 'Movido',
  retirar: 'Retirado',
  confirmar: 'Confirmação',
  desconfirmar: 'Confirmação desfeita',
  cancelar: 'Cancelamento',
  repor: 'Reposição',
  equipa: 'Equipa',
  ordem: 'Ordem do dia',
  operado: 'Operado',
  desfazer_operado: 'Operado desfeito',
  editar_operado: 'Operado editado',
  sessao_criada: 'Sessão criada',
  sessao_editada: 'Sessão editada',
  sessao_apagada: 'Sessão apagada',
  sessao_estado: 'Estado da sessão',
  geracao: 'Geração',
  versao_guardada: 'Versão guardada',
  versao_restaurada: 'Restauro',
};

const mesRelativo = (mes: string, delta: number) => {
  const [a, m] = mes.split('-').map(Number);

  return new Date(Date.UTC(a, m - 1 + delta, 1)).toISOString().slice(0, 7);
};

const quando = (iso: string) => new Date(iso).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function FormGuardar({ blocoId, mes, aoConcluir }: { blocoId: number; mes: string; aoConcluir: () => void }) {
  const [enviar, aEnviar] = useAcaoForm(guardarVersao, aoConcluir);

  return (
    <form action={enviar} className="grid gap-4 p-5 pt-3">
      <input type="hidden" name="bloco_id" value={blocoId} />
      <input type="hidden" name="mes" value={mes} />
      <Field rotulo="Nome da versão" dica="Por exemplo: “Escala aprovada”, “Antes das férias”.">
        <Input name="nome" required autoFocus autoComplete="off" />
      </Field>
      <div className="flex justify-end">
        <Button disabled={aEnviar}>
          {aEnviar && <LoaderCircle className="animate-spin" />}
          Guardar versão
        </Button>
      </div>
    </form>
  );
}

export default function EscalaVersoes({
  blocoId,
  blocoNome,
  mes,
  versoes,
  registo,
  totalRegisto,
  limite,
  desdeId,
}: {
  blocoId: number;
  blocoNome: string;
  mes: string;
  versoes: VersaoLinha[];
  registo: LinhaRegisto[];
  totalRegisto: number;
  limite: number;
  desdeId: number | null;
}) {
  const [guardar, setGuardar] = useState(false);
  const [pedido, setPedido] = useState<PedidoConfirmacao | null>(null);
  const [ano, nMes] = mes.split('-').map(Number);
  const q = (m: string) => `/escala?bloco=${blocoId}&mes=${m}`;
  const versaoDesde = versoes.find((v) => v.id === desdeId);

  return (
    <>
      <PageHeader titulo={`Versões da escala · ${MESES[nMes - 1]} ${ano}`} descricao={`${blocoNome} · guarde a escala do mês, consulte o registo das alterações e volte atrás quando for preciso.`}>
        <Button asChild variant="outline" size="icon" aria-label="Mês anterior">
          <Link href={q(mesRelativo(mes, -1))}>
            <ChevronLeft />
          </Link>
        </Button>
        <Button asChild variant="outline" size="icon" aria-label="Mês seguinte">
          <Link href={q(mesRelativo(mes, 1))}>
            <ChevronRight />
          </Link>
        </Button>
        <Button onClick={() => setGuardar(true)}>
          <Save />
          Guardar versão
        </Button>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card className="self-start">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Archive className="size-4 text-primary" />
              Versões guardadas ({versoes.length})
            </CardTitle>
          </CardHeader>

          {versoes.length === 0 ? (
            <div className="p-4 pt-0">
              <EmptyState icon={Archive} titulo="Ainda sem versões deste mês" descricao="Guarde uma versão quando a escala estiver como pretende. Poderá restaurá-la mais tarde." />
            </div>
          ) : (
            <ul className="divide-y border-t">
              {versoes.map((v) => (
                <li key={v.id} className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{v.nome}</span>
                    {v.automatica && <Badge variant="muted">automática</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {quando(v.criadaEm)} · {v.utilizador ?? 'automático'} · {v.nSessoes} {v.nSessoes === 1 ? 'sessão' : 'sessões'} · {v.nDoentes} {v.nDoentes === 1 ? 'doente' : 'doentes'}
                  </p>
                  <p className="text-xs">
                    {v.alteracoesDesde === 0 ? (
                      <span className="text-muted-foreground">Sem alterações desde esta versão.</span>
                    ) : (
                      <Link href={`${q(mes)}&desde=${v.id}`} className="text-primary hover:underline">
                        {v.alteracoesDesde} {v.alteracoesDesde === 1 ? 'alteração' : 'alterações'} desde esta versão
                      </Link>
                    )}
                  </p>
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setPedido({
                          titulo: 'Restaurar esta versão',
                          descricao: `A escala de ${MESES[nMes - 1].toLowerCase()} volta a ficar como em “${v.nome}” (${quando(v.criadaEm)}): sessões e marcações criadas depois desaparecem e as apagadas voltam. Antes de restaurar guardamos o estado atual como versão automática, para poder voltar atrás.`,
                          rotulo: 'Restaurar',
                          destrutivo: true,
                          acao: () => restaurarVersao(v.id),
                        })
                      }
                    >
                      <RotateCcw />
                      Restaurar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setPedido({ titulo: 'Apagar versão', descricao: `Apagar “${v.nome}”? O registo das alterações mantém-se.`, rotulo: 'Apagar', destrutivo: true, acao: () => apagarVersao(v.id) })}
                    >
                      <Trash2 />
                      Apagar
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="self-start">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-4 text-primary" />
              Registo de alterações ({totalRegisto})
            </CardTitle>
            {versaoDesde && (
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                Desde “{versaoDesde.nome}”
                <Button asChild variant="secondary" size="sm">
                  <Link href={q(mes)}>Ver tudo</Link>
                </Button>
              </p>
            )}
          </CardHeader>

          {registo.length === 0 ? (
            <div className="p-4 pt-0">
              <EmptyState icon={History} titulo="Sem alterações registadas" descricao="As marcações, cancelamentos, mudanças de sessão e restantes alterações deste mês aparecem aqui." />
            </div>
          ) : (
            <>
              <ol className="divide-y border-t">
                {registo.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-2.5 text-sm">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="muted">{ACAO[l.acao] ?? l.acao}</Badge>
                        <span>{l.descricao}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{l.utilizador ?? 'Automático'}</p>
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{quando(l.criadoEm)}</span>
                  </li>
                ))}
              </ol>
              {totalRegisto > registo.length && (
                <div className="border-t p-3 text-center">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`${q(mes)}${desdeId ? `&desde=${desdeId}` : ''}&ver=${limite + 50}`}>Ver mais ({totalRegisto - registo.length})</Link>
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      <Dialog open={guardar} onOpenChange={setGuardar}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Guardar versão da escala</DialogTitle>
            <DialogDescription>
              {MESES[nMes - 1]} {ano}: guarda as sessões e as marcações como estão agora.
            </DialogDescription>
          </DialogHeader>
          {guardar && <FormGuardar blocoId={blocoId} mes={mes} aoConcluir={() => setGuardar(false)} />}
        </DialogContent>
      </Dialog>

      <ConfirmarDialogo pedido={pedido} aoFechar={() => setPedido(null)} />
    </>
  );
}
