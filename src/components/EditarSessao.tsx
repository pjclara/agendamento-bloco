'use client';

import { editarSessao } from '@/app/actions';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { SessaoMapa } from '@/lib/consultas';
import FormSessao from './FormSessao';

/** Janela de edição de uma sessão (aberta a partir do menu da sessão). */
export default function EditarSessao({
  s,
  equipa,
  anestesistas,
  aberto,
  aoFechar,
}: {
  s: SessaoMapa | null;
  equipa: { id: number; nome: string }[];
  anestesistas: { id: number; nome: string }[];
  aberto: boolean;
  aoFechar: () => void;
}) {
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Editar sessão</DialogTitle>
          <DialogDescription>
            {s?.data} · {s?.inicio}–{s?.fim}
          </DialogDescription>
        </DialogHeader>
        {aberto && s && (
          <FormSessao
            key={s.id}
            acao={editarSessao}
            equipa={equipa}
            anestesistas={anestesistas}
            valores={{ id: s.id, data: s.data, inicio: s.inicio, fim: s.fim, cirurgiaoId: s.cirurgiaoId, ajudanteId: s.ajudanteId, anestesistaId: s.anestesistaId }}
            dataFixa={!!s.modeloSessaoId}
            rotulo="Guardar"
            aoConcluir={aoFechar}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
