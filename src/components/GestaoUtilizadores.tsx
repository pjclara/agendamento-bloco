'use client';

import { LoaderCircle, Plus, Search, ShieldCheck, UserCog, X } from 'lucide-react';
import { useState } from 'react';
import { atribuirAcesso, criarUtilizador, editarUtilizador, removerAcesso } from '@/app/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/select';
import type { UtilizadorLinha } from '@/lib/utilizadores';
import { mostrarResultado } from './Toast';
import { useAcaoForm } from './useAcaoForm';

type Bloco = { id: number; nome: string };
type Dialogo = { tipo: 'novo' } | { tipo: 'editar'; id: number } | { tipo: 'acessos'; id: number } | null;

const ROTULO: Record<string, string> = {
  cirurgiao: 'Cirurgião',
  secretariado: 'Secretariado',
  coordenacao: 'Coordenação',
  enfermagem: 'Enfermagem',
  anestesista: 'Anestesista',
  admin: 'Admin do bloco',
};

const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

function Botao({ aEnviar, children }: { aEnviar: boolean; children: React.ReactNode }) {
  return (
    <Button disabled={aEnviar}>
      {aEnviar && <LoaderCircle className="animate-spin" />}
      {children}
    </Button>
  );
}

function SelectBloco({ blocos, obrigatorio }: { blocos: Bloco[]; obrigatorio: boolean }) {
  return (
    <Select name="bloco_id" required={obrigatorio} className="w-full">
      {!obrigatorio && <option value="">— sem bloco —</option>}
      {blocos.map((b) => (
        <option key={b.id} value={b.id}>
          {b.nome}
        </option>
      ))}
    </Select>
  );
}

function SelectPerfil({ perfis, obrigatorio }: { perfis: string[]; obrigatorio: boolean }) {
  return (
    <Select name="perfil" required={obrigatorio} className="w-full">
      {!obrigatorio && <option value="">— sem perfil —</option>}
      {perfis.map((p) => (
        <option key={p} value={p}>
          {ROTULO[p]}
        </option>
      ))}
    </Select>
  );
}

function FormNovo({ blocos, perfis, aoConcluir }: { blocos: Bloco[]; perfis: string[]; aoConcluir: () => void }) {
  const [enviar, aEnviar] = useAcaoForm(criarUtilizador, aoConcluir);

  return (
    <form action={enviar} className="grid gap-4 p-5 pt-3 sm:grid-cols-2">
      <Field rotulo="Nome">
        <Input name="nome" required autoComplete="off" />
      </Field>
      <Field rotulo="Email (opcional)">
        <Input name="email" type="email" autoComplete="off" />
      </Field>
      <Field
        rotulo="Palavra-passe"
        dica="Obrigatória se indicar email (mínimo de 10 caracteres). Sem email, cria-se um profissional sem acesso à app, por exemplo o anestesista."
        className="sm:col-span-2"
      >
        <Input name="palavra" type="password" minLength={10} autoComplete="new-password" />
      </Field>
      <Field rotulo="Bloco (opcional)">
        <SelectBloco blocos={blocos} obrigatorio={false} />
      </Field>
      <Field rotulo="Perfil (opcional)">
        <SelectPerfil perfis={perfis} obrigatorio={false} />
      </Field>
      <div className="flex justify-end sm:col-span-2">
        <Botao aEnviar={aEnviar}>Criar utilizador</Botao>
      </div>
    </form>
  );
}

function FormEditar({ u, eu, aoConcluir }: { u: UtilizadorLinha; eu: boolean; aoConcluir: () => void }) {
  const [enviar, aEnviar] = useAcaoForm(editarUtilizador, aoConcluir);

  return (
    <form action={enviar} className="grid gap-4 p-5 pt-3 sm:grid-cols-2">
      <input type="hidden" name="id" value={u.id} />
      <Field rotulo="Nome">
        <Input name="nome" defaultValue={u.nome} required />
      </Field>
      <Field rotulo={u.comAcesso ? 'Email (usado para entrar)' : 'Email (opcional)'}>
        <Input name="email" type="email" defaultValue={u.email ?? ''} required={u.comAcesso} autoComplete="off" />
      </Field>
      <Field
        rotulo={u.comAcesso ? 'Nova palavra-passe' : 'Palavra-passe'}
        dica={u.comAcesso ? 'Deixe em branco para manter a atual.' : 'Sem acesso à app. Para dar acesso, indique email e palavra-passe.'}
        className="sm:col-span-2"
      >
        <Input name="palavra" type="password" minLength={10} autoComplete="new-password" />
      </Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="ativo" defaultChecked={u.ativo} disabled={eu} className="size-4 accent-[var(--primary)]" />
        Conta ativa
        {eu && <span className="text-xs text-muted-foreground">(não pode desativar a sua própria conta)</span>}
      </label>
      {eu && <input type="hidden" name="ativo" value="on" />}
      <div className="flex justify-end sm:col-span-2">
        <Botao aEnviar={aEnviar}>Guardar</Botao>
      </div>
    </form>
  );
}

function Acessos({ u, blocos, perfis }: { u: UtilizadorLinha; blocos: Bloco[]; perfis: string[] }) {
  const [enviar, aEnviar] = useAcaoForm(atribuirAcesso);

  return (
    <div className="space-y-4 p-5 pt-3">
      <ul className="space-y-2">
        {u.acessos.length === 0 && <li className="text-sm text-muted-foreground">Sem acesso a blocos.</li>}
        {u.acessos.map((a) => (
          <li key={a.blocoId} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
            <span>
              <span className="font-medium">{a.bloco}</span> · {ROTULO[a.perfil] ?? a.perfil}
            </span>
            <Button variant="ghost" size="icon" aria-label={`Remover acesso ao ${a.bloco}`} className="size-7" onClick={async () => mostrarResultado(await removerAcesso(u.id, a.blocoId))}>
              <X />
            </Button>
          </li>
        ))}
      </ul>

      <form action={enviar} className="grid gap-3 rounded-lg bg-muted/50 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <input type="hidden" name="user_id" value={u.id} />
        <Field rotulo="Bloco">
          <SelectBloco blocos={blocos} obrigatorio />
        </Field>
        <Field rotulo="Perfil">
          <SelectPerfil perfis={perfis} obrigatorio />
        </Field>
        <Botao aEnviar={aEnviar}>Atribuir</Botao>
      </form>
      <p className="text-xs text-muted-foreground">Atribuir a um bloco onde já tem acesso altera o perfil.</p>
    </div>
  );
}

export default function GestaoUtilizadores({
  utilizadores,
  blocos,
  perfis,
  euId,
}: {
  utilizadores: UtilizadorLinha[];
  blocos: Bloco[];
  perfis: string[];
  euId: number;
}) {
  const [busca, setBusca] = useState('');
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const fechar = () => setDialogo(null);

  const q = busca.trim().toLowerCase();
  const lista = q ? utilizadores.filter((u) => u.nome.toLowerCase().includes(q) || (u.email ?? "").toLowerCase().includes(q)) : utilizadores;
  const alvo = dialogo && dialogo.tipo !== 'novo' ? utilizadores.find((u) => u.id === dialogo.id) : undefined;

  return (
    <>
      <PageHeader titulo="Utilizadores" descricao="Contas, perfis e acessos aos blocos.">
        <Button onClick={() => setDialogo({ tipo: 'novo' })}>
          <Plus />
          Novo utilizador
        </Button>
      </PageHeader>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
        <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar por nome ou email…" aria-label="Pesquisar utilizadores" className="pl-8" />
      </div>

      {lista.length === 0 ? (
        <EmptyState icon={UserCog} titulo="Nenhum utilizador encontrado" descricao="Experimente outra pesquisa." />
      ) : (
        <ul className="space-y-3">
          {lista.map((u) => {
            const eu = u.id === euId;

            return (
              <li key={u.id}>
                <Card className="flex flex-wrap items-center gap-4 p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">{iniciais(u.nome)}</span>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{u.nome}</span>
                      {u.isAdmin && (
                        <Badge>
                          <ShieldCheck className="mr-1 size-3" />
                          Administrador
                        </Badge>
                      )}
                      {!u.ativo && <Badge variant="destructive">Inativo</Badge>}
                      {!u.comAcesso && <Badge variant="muted">Sem acesso à app</Badge>}
                      {eu && <Badge variant="muted">Você</Badge>}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">{u.email ?? 'Sem email'}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {u.acessos.length === 0 && <span className="text-xs text-muted-foreground">Sem acesso a blocos</span>}
                      {u.acessos.map((a) => (
                        <Badge key={a.blocoId} variant="muted">
                          {a.bloco} · {ROTULO[a.perfil] ?? a.perfil}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!eu && (
                      <Button variant="outline" size="sm" onClick={() => setDialogo({ tipo: 'acessos', id: u.id })}>
                        Acessos
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => setDialogo({ tipo: 'editar', id: u.id })}>
                      Editar
                    </Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!dialogo} onOpenChange={(a) => !a && fechar()}>
        <DialogContent className="max-w-xl">
          {dialogo?.tipo === 'novo' && (
            <>
              <DialogHeader>
                <DialogTitle>Novo utilizador</DialogTitle>
                <DialogDescription>Crie a conta e, se quiser, já atribua um bloco e um perfil.</DialogDescription>
              </DialogHeader>
              <FormNovo blocos={blocos} perfis={perfis} aoConcluir={fechar} />
            </>
          )}
          {dialogo?.tipo === 'editar' && alvo && (
            <>
              <DialogHeader>
                <DialogTitle>Editar utilizador</DialogTitle>
                <DialogDescription>{alvo.nome}</DialogDescription>
              </DialogHeader>
              <FormEditar key={alvo.id} u={alvo} eu={alvo.id === euId} aoConcluir={fechar} />
            </>
          )}
          {dialogo?.tipo === 'acessos' && alvo && (
            <>
              <DialogHeader>
                <DialogTitle>Acessos e perfis</DialogTitle>
                <DialogDescription>{alvo.nome}</DialogDescription>
              </DialogHeader>
              <Acessos u={alvo} blocos={blocos} perfis={perfis} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
