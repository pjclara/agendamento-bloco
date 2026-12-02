import Link from 'next/link';
import { redirect } from 'next/navigation';
import EditarProposta from '@/components/EditarProposta';
import NovaPropostaModal from '@/components/NovaPropostaModal';
import RemoverDaLista from '@/components/RemoverDaLista';
import { podeDecidir, podeMarcar } from '@/lib/acesso';
import { listaEspera, listarPrioridades, opcoesDoCatalogo } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';

const REGIME: Record<string, string> = { ambulatorio: 'Ambulatório', internado: 'Internado' };

const COR: Record<string, string> = {
  Urgente: 'bg-red-100 text-red-800',
  Prioritário: 'bg-amber-100 text-amber-800',
  Normal: 'bg-gray-100 text-gray-700',
};

export default async function ListaEspera({ searchParams }: { searchParams: Promise<{ bloco?: string; q?: string }> }) {
  const sp = await searchParams;
  const { bloco, user } = await contexto(sp.bloco);

  if (!bloco) {
    if (user.isAdmin) {
      redirect('/utilizadores');
    }

    return null;
  }

  const [completa, prioridades, opcoes] = await Promise.all([listaEspera(bloco.id), listarPrioridades(), opcoesDoCatalogo()]);
  const q = (sp.q ?? '').trim().toLowerCase();
  const lista = q
    ? completa.filter((p) => [p.doente, p.processo, p.patologia, p.intervencao, p.cirurgiao, p.origem].some((v) => v.toLowerCase().includes(q)))
    : completa;
  const agendar = podeMarcar(bloco.perfil);
  const retira = (cirurgiaoId: number) => podeDecidir(bloco.perfil) || (bloco.perfil === 'cirurgiao' && cirurgiaoId === user.id);

  return (
    <>
      <div className="flex items-baseline justify-between">
        <h1 className="text-xl font-semibold">Lista de espera · {bloco.nome}</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">
            {q ? `${lista.length} de ${completa.length} doentes · pesquisa "${sp.q}"` : `${lista.length} doentes`}
          </span>
          {podeMarcar(bloco.perfil) && <NovaPropostaModal blocoId={bloco.id} origens={opcoes.origens} prioridades={prioridades} opcoes={opcoes} />}
        </div>
      </div>

      {lista.length === 0 ? (
        <p className="text-gray-500">Sem doentes em lista neste bloco.</p>
      ) : (
        <div className="overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-3 py-2">Prioridade</th>
                <th className="px-3 py-2">Doente</th>
                <th className="px-3 py-2">Origem</th>
                <th className="px-3 py-2">Patologia</th>
                <th className="px-3 py-2">Intervenção</th>
                <th className="px-3 py-2">Regime</th>
                <th className="px-3 py-2">Cirurgião</th>
                <th className="px-3 py-2 text-right">Dias em lista</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {lista.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2">
                    <span className={'px-2 py-0.5 rounded text-xs font-medium ' + (COR[p.prioridade] ?? 'bg-gray-100 text-gray-700')}>
                      {p.prioridade}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-medium">{p.doente}</div>
                    <div className="text-xs text-gray-500">Proc. {p.processo}</div>
                  </td>
                  <td className="px-3 py-2">{p.origem}</td>
                  <td className="px-3 py-2 max-w-xs">{p.patologia}</td>
                  <td className="px-3 py-2 max-w-xs">{p.intervencao}</td>
                  <td className="px-3 py-2">{REGIME[p.regime] ?? p.regime}</td>
                  <td className="px-3 py-2">{p.cirurgiao}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{p.diasEmLista}</td>
                  <td className="px-3 py-2 text-right space-x-3 whitespace-nowrap">
                    {agendar && (
                      <Link href={`/mapa?bloco=${bloco.id}&proposta=${p.id}`} className="text-indigo-600 hover:underline">
                        Agendar
                      </Link>
                    )}
                    {retira(p.cirurgiaoId) && (
                      <>
                        <EditarProposta p={p} origens={opcoes.origens} prioridades={prioridades} opcoes={opcoes} />
                        <RemoverDaLista propostaId={p.id} doente={p.doente} />
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
