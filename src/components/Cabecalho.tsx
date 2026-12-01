'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { avisoLido, sair } from '@/app/actions';

type Bloco = { id: number; nome: string; perfil: string };
type Aviso = { id: number; doente: string; processo: string; intervencao: string; dataSessao: string; motivo: string };

export default function Cabecalho({ blocos, avisos, nome, admin }: { blocos: Bloco[]; avisos: Aviso[]; nome: string; admin: boolean }) {
  const caminho = usePathname();
  const params = useSearchParams();
  const atual = blocos.find((b) => String(b.id) === params.get('bloco')) ?? blocos[0];
  const q = atual ? `?bloco=${atual.id}` : '';
  const geste = atual && ['coordenacao', 'admin'].includes(atual.perfil);

  const aba = (href: string, rotulo: string) => (
    <Link
      href={`${href}${q}`}
      className={
        'px-3 py-2 text-sm font-medium border-b-2 ' +
        (caminho === href ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-600 hover:text-gray-900')
      }
    >
      {rotulo}
    </Link>
  );

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex gap-1">
          {atual && aba('/lista', 'Lista de espera')}
          {atual && aba('/mapa', 'Mapa semanal')}
          {atual && aba('/mapa/mensal', 'Mapa mensal')}
          {atual && aba('/propostas/nova', 'Nova proposta')}
          {geste && aba('/horarios', 'Horários')}
          {admin && aba('/utilizadores', 'Utilizadores')}
          {admin && aba('/blocos', 'Blocos')}
          {admin && aba('/opcoes', 'Patologias e intervenções')}
        </nav>

        <div className="flex items-center gap-3 py-2">
          {avisos.length > 0 && (
            <details className="relative">
              <summary className="cursor-pointer list-none px-3 py-1 rounded-full text-sm bg-red-100 text-red-800 font-medium">
                {avisos.length} {avisos.length === 1 ? 'aviso' : 'avisos'}
              </summary>
              <ul className="absolute right-0 z-10 mt-2 w-80 rounded border border-gray-200 bg-white shadow p-2 space-y-2 text-xs">
                {avisos.map((a) => (
                  <li key={a.id} className="border-b border-gray-100 pb-2 last:border-0">
                    <div className="font-medium">Marcação cancelada: {a.doente}</div>
                    <div className="text-gray-600">
                      Proc. {a.processo} · {a.intervencao}
                    </div>
                    <div className="text-gray-600">Sessão de {a.dataSessao}</div>
                    <div className="text-gray-600">Motivo: {a.motivo}</div>
                    <button className="text-indigo-600 hover:underline mt-1" onClick={() => avisoLido(a.id)}>
                      Marcar como lido
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}

          {blocos.length > 1 &&
            blocos.map((b) => (
              <Link
                key={b.id}
                href={`${caminho}?bloco=${b.id}`}
                className={
                  'px-3 py-1 rounded-full text-sm border ' +
                  (atual?.id === b.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50')
                }
              >
                {b.nome}
              </Link>
            ))}

          <Link href="/conta" className="text-sm text-gray-500 hover:underline" title="A minha conta">
            {nome}
          </Link>
          <form action={sair}>
            <button className="text-sm text-gray-600 hover:underline">Sair</button>
          </form>
        </div>
      </div>
    </header>
  );
}
