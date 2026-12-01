'use client';

import { useActionState } from 'react';
import { atualizarConta, mudarPalavra } from '@/app/actions';

const campo = 'w-full rounded border border-gray-300 px-2 py-1.5 text-sm';
const botao = 'rounded bg-indigo-600 text-white px-4 py-2 text-sm font-medium disabled:opacity-50';

function Mensagem({ estado }: { estado: { erro?: string; info?: string } | undefined }) {
  if (estado?.erro) return <p className="text-sm text-red-600">{estado.erro}</p>;
  if (estado?.info) return <p className="text-sm text-green-700">{estado.info}</p>;

  return null;
}

export default function MinhaConta({ nome, email }: { nome: string; email: string }) {
  const [dados, guardar, aGuardar] = useActionState(atualizarConta, undefined);
  const [pal, mudar, aMudar] = useActionState(mudarPalavra, undefined);

  return (
    <div className="max-w-md space-y-6">
      <form action={guardar} className="rounded border border-gray-200 bg-white p-4 space-y-3">
        <h2 className="font-medium">Dados</h2>
        <label className="block text-sm">
          <span className="block mb-1 text-gray-700">Nome</span>
          <input name="nome" defaultValue={nome} required className={campo} />
        </label>
        <label className="block text-sm">
          <span className="block mb-1 text-gray-700">Email (usado para entrar)</span>
          <input name="email" type="email" defaultValue={email} required autoComplete="username" className={campo} />
        </label>
        <Mensagem estado={dados} />
        <button disabled={aGuardar} className={botao}>
          Guardar
        </button>
      </form>

      <form action={mudar} key={pal?.info} className="rounded border border-gray-200 bg-white p-4 space-y-3">
        <h2 className="font-medium">Mudar palavra-passe</h2>
        <label className="block text-sm">
          <span className="block mb-1 text-gray-700">Palavra-passe atual</span>
          <input name="atual" type="password" required autoComplete="current-password" className={campo} />
        </label>
        <label className="block text-sm">
          <span className="block mb-1 text-gray-700">Nova palavra-passe (mín. 10 caracteres)</span>
          <input name="nova" type="password" required minLength={10} autoComplete="new-password" className={campo} />
        </label>
        <label className="block text-sm">
          <span className="block mb-1 text-gray-700">Repetir nova palavra-passe</span>
          <input name="confirmacao" type="password" required minLength={10} autoComplete="new-password" className={campo} />
        </label>
        <Mensagem estado={pal} />
        <button disabled={aMudar} className={botao}>
          Mudar palavra-passe
        </button>
      </form>
    </div>
  );
}
