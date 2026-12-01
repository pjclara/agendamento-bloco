'use client';

import { useActionState } from 'react';
import { atribuirAcesso, criarUtilizador, editarUtilizador, removerAcesso } from '@/app/actions';
import type { UtilizadorLinha } from '@/lib/utilizadores';

type Bloco = { id: number; nome: string };

const ROTULO: Record<string, string> = {
  cirurgiao: 'Cirurgião',
  secretariado: 'Secretariado',
  coordenacao: 'Coordenação',
  enfermagem: 'Enfermagem',
  admin: 'Admin do bloco',
};

const campo = 'rounded border border-gray-300 px-2 py-1 text-sm';
const botao = 'rounded bg-indigo-600 text-white px-3 py-1.5 text-sm disabled:opacity-50';

function SelectPerfil({ perfis, obrigatorio }: { perfis: string[]; obrigatorio: boolean }) {
  return (
    <select name="perfil" required={obrigatorio} className={campo}>
      {!obrigatorio && <option value="">— sem bloco —</option>}
      {perfis.map((p) => (
        <option key={p} value={p}>
          {ROTULO[p]}
        </option>
      ))}
    </select>
  );
}

function SelectBloco({ blocos, obrigatorio }: { blocos: Bloco[]; obrigatorio: boolean }) {
  return (
    <select name="bloco_id" required={obrigatorio} className={campo}>
      {!obrigatorio && <option value="">— sem bloco —</option>}
      {blocos.map((b) => (
        <option key={b.id} value={b.id}>
          {b.nome}
        </option>
      ))}
    </select>
  );
}

function Novo({ blocos, perfis }: { blocos: Bloco[]; perfis: string[] }) {
  const [estado, acao, aEnviar] = useActionState(criarUtilizador, undefined);

  return (
    <details className="rounded border border-gray-200 bg-white">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium">+ Novo utilizador</summary>
      <form action={acao} className="p-3 flex flex-wrap items-end gap-3 border-t border-gray-100">
        <label className="text-xs text-gray-600">
          Nome
          <input name="nome" required className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Email
          <input name="email" type="email" required className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Palavra-passe (mín. 10)
          <input name="palavra" type="password" required minLength={10} autoComplete="new-password" className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Bloco
          <SelectBloco blocos={blocos} obrigatorio={false} />
        </label>
        <label className="text-xs text-gray-600">
          Perfil
          <SelectPerfil perfis={perfis} obrigatorio={false} />
        </label>
        <button disabled={aEnviar} className={botao}>
          Criar
        </button>
        {estado?.erro && <p className="w-full text-sm text-red-600">{estado.erro}</p>}
      </form>
    </details>
  );
}

function Linha({ u, blocos, perfis, eu }: { u: UtilizadorLinha; blocos: Bloco[]; perfis: string[]; eu: boolean }) {
  const [edicao, editar, aGuardar] = useActionState(editarUtilizador, undefined);
  const [acesso, atribuir, aAtribuir] = useActionState(atribuirAcesso, undefined);
  const erro = edicao?.erro ?? acesso?.erro;

  return (
    <li className="rounded border border-gray-200 bg-white p-3 space-y-3">
      <form action={editar} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={u.id} />
        <label className="text-xs text-gray-600">
          Nome
          <input name="nome" defaultValue={u.nome} required className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Email
          <input name="email" type="email" defaultValue={u.email} required className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Nova palavra-passe
          <input name="palavra" type="password" minLength={10} autoComplete="new-password" placeholder="(manter)" className={campo + ' block'} />
        </label>
        <label className="text-sm flex items-center gap-1 pb-1">
          <input type="checkbox" name="ativo" defaultChecked={u.ativo} disabled={eu} />
          Ativo
        </label>
        {eu && <input type="hidden" name="ativo" value="on" />}
        <button disabled={aGuardar} className={botao}>
          Guardar
        </button>
        {u.isAdmin && <span className="text-xs px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">Administrador</span>}
      </form>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {u.acessos.length === 0 && <span className="text-gray-500">Sem acesso a blocos.</span>}
        {u.acessos.map((a) => (
          <span key={a.blocoId} className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5">
            {a.bloco} · {ROTULO[a.perfil] ?? a.perfil}
            {!eu && (
              <button type="button" aria-label="Remover acesso" className="text-gray-500 hover:text-red-600" onClick={() => removerAcesso(u.id, a.blocoId)}>
                ×
              </button>
            )}
          </span>
        ))}
      </div>

      {!eu && (
        <form action={atribuir} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="user_id" value={u.id} />
          <SelectBloco blocos={blocos} obrigatorio />
          <SelectPerfil perfis={perfis} obrigatorio />
          <button disabled={aAtribuir} className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50 disabled:opacity-50">
            Atribuir / alterar perfil
          </button>
        </form>
      )}

      {erro && <p className="text-sm text-red-600">{erro}</p>}
    </li>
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
  return (
    <div className="space-y-3">
      <Novo blocos={blocos} perfis={perfis} />
      <ul className="space-y-3">
        {utilizadores.map((u) => (
          <Linha key={u.id} u={u} blocos={blocos} perfis={perfis} eu={u.id === euId} />
        ))}
      </ul>
    </div>
  );
}
