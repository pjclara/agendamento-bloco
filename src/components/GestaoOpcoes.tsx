'use client';

import { Plus, Save, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { apagarOpcao, criarOpcao, renomearOpcao } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmarDialogo, type PedidoConfirmacao } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { useAcaoForm } from './useAcaoForm';

type Opcao = { id: number; tipo: string; nome: string };

function Nova({ tipo, rotulo }: { tipo: string; rotulo: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const [enviar, aEnviar] = useAcaoForm(criarOpcao, () => ref.current?.reset());

  return (
    <form ref={ref} action={enviar} className="flex gap-2 px-4 pb-3">
      <input type="hidden" name="tipo" value={tipo} />
      <Input name="nome" required placeholder={`Nova ${rotulo}…`} aria-label={`Nova ${rotulo}`} autoComplete="off" />
      <Button disabled={aEnviar}>
        <Plus />
        Adicionar
      </Button>
    </form>
  );
}

function Linha({ o, aoApagar }: { o: Opcao; aoApagar: (o: Opcao) => void }) {
  const [enviar, aEnviar] = useAcaoForm(renomearOpcao);

  return (
    <li>
      <form action={enviar} className="flex items-center gap-2 px-4 py-2">
        <input type="hidden" name="id" value={o.id} />
        <Input name="nome" defaultValue={o.nome} required aria-label="Nome" className="h-8 border-transparent bg-transparent shadow-none hover:border-input focus-visible:bg-card" />
        <Button variant="ghost" size="icon" className="size-8 shrink-0" disabled={aEnviar} aria-label={`Guardar ${o.nome}`} title="Guardar">
          <Save />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0 text-destructive hover:text-destructive" aria-label={`Apagar ${o.nome}`} title="Apagar" onClick={() => aoApagar(o)}>
          <Trash2 />
        </Button>
      </form>
    </li>
  );
}

function Secao({ titulo, tipo, rotulo, opcoes, aoApagar }: { titulo: string; tipo: string; rotulo: string; opcoes: Opcao[]; aoApagar: (o: Opcao) => void }) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>
          {titulo} <span className="text-sm font-normal text-muted-foreground">({opcoes.length})</span>
        </CardTitle>
      </CardHeader>
      <Nova tipo={tipo} rotulo={rotulo} />
      <ul className="max-h-[28rem] divide-y overflow-y-auto border-t">
        {opcoes.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">Sem opções.</li>}
        {opcoes.map((o) => (
          <Linha key={o.id} o={o} aoApagar={aoApagar} />
        ))}
      </ul>
    </Card>
  );
}

export default function GestaoOpcoes({ opcoes }: { opcoes: Opcao[] }) {
  const [pedido, setPedido] = useState<PedidoConfirmacao | null>(null);

  const apagar = (o: Opcao) =>
    setPedido({
      titulo: 'Apagar opção',
      descricao: `“${o.nome}” deixa de ser sugerida nos formulários. As propostas existentes mantêm o texto.`,
      rotulo: 'Apagar',
      destrutivo: true,
      acao: () => apagarOpcao(o.id),
    });

  return (
    <>
      <PageHeader titulo="Listas de opções" descricao="Patologias, intervenções e origens sugeridas nos formulários. Renomear atualiza também as propostas que a usam." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Secao titulo="Patologias" tipo="patologia" rotulo="patologia" opcoes={opcoes.filter((o) => o.tipo === 'patologia')} aoApagar={apagar} />
        <Secao titulo="Intervenções" tipo="intervencao" rotulo="intervenção" opcoes={opcoes.filter((o) => o.tipo === 'intervencao')} aoApagar={apagar} />
        <Secao titulo="Origens" tipo="origem" rotulo="origem" opcoes={opcoes.filter((o) => o.tipo === 'origem')} aoApagar={apagar} />
      </div>

      <ConfirmarDialogo pedido={pedido} aoFechar={() => setPedido(null)} />
    </>
  );
}
