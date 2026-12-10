'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { criarSessaoAvulsa } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import FormSessao from './FormSessao';

export default function NovaSessao({ blocoId, equipa, anestesistas }: { blocoId: number; equipa: { id: number; nome: string }[]; anestesistas: { id: number; nome: string }[] }) {
  const [aberto, setAberto] = useState(false);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus />
          Sessão avulsa
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Nova sessão avulsa</DialogTitle>
          <DialogDescription>Sessão pontual, fora dos horários semanais.</DialogDescription>
        </DialogHeader>
        {aberto && <FormSessao acao={criarSessaoAvulsa} equipa={equipa} anestesistas={anestesistas} blocoId={blocoId} rotulo="Criar sessão" aoConcluir={() => setAberto(false)} />}
      </DialogContent>
    </Dialog>
  );
}
