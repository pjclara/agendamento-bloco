'use client';

import { useActionState } from 'react';
import { entrar } from '../actions';

export default function Login() {
  const [estado, acao, aEnviar] = useActionState(entrar, undefined);

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <form action={acao} className="w-full max-w-sm bg-white rounded border border-gray-200 p-6 space-y-4">
        <h1 className="text-lg font-semibold">Agendamento dos blocos</h1>

        <label className="block text-sm">
          <span className="block mb-1 text-gray-700">Email</span>
          <input name="email" type="email" required autoComplete="username" className="w-full rounded border border-gray-300 px-2 py-1.5" />
        </label>

        <label className="block text-sm">
          <span className="block mb-1 text-gray-700">Palavra-passe</span>
          <input
            name="palavra_passe"
            type="password"
            required
            autoComplete="current-password"
            className="w-full rounded border border-gray-300 px-2 py-1.5"
          />
        </label>

        {estado?.erro && <p className="text-sm text-red-600">{estado.erro}</p>}

        <button
          type="submit"
          disabled={aEnviar}
          className="w-full rounded bg-indigo-600 text-white py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          Entrar
        </button>
      </form>
    </main>
  );
}
