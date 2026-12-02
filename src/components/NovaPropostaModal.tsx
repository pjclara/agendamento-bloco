'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import FormProposta, { type SessaoAberta } from './FormProposta';

/** Botão que abre o registo de uma proposta numa janela (modal). */
export default function NovaPropostaModal({
  blocoId,
  origens,
  prioridades,
  opcoes,
  aoCriar,
  equipa,
  meuId,
  sessoes,
}: {
  blocoId: number;
  origens: string[];
  prioridades: { id: number; nome: string }[];
  opcoes: { patologias: string[]; intervencoes: string[]; origens: string[] };
  aoCriar?: (propostaId: number) => void;
  equipa: { id: number; nome: string }[];
  meuId: number;
  sessoes: SessaoAberta[];
}) {
  const [aberto, setAberto] = useState(false);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button type="button">
          <Plus />
          Adicionar proposta
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova proposta cirúrgica</DialogTitle>
          <DialogDescription>Regista o doente na lista de espera do bloco.</DialogDescription>
        </DialogHeader>
        {aberto && (
          <FormProposta
            blocoId={blocoId}
            equipa={equipa}
            meuId={meuId}
            sessoes={sessoes}
            origens={origens}
            prioridades={prioridades}
            opcoes={opcoes}
            onCriada={(id) => {
              setAberto(false);
              aoCriar?.(id);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
