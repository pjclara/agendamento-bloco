import Link from 'next/link';
import ListaSessoes from '@/components/ListaSessoes';
import NovaSessao from '@/components/NovaSessao';
import { dadosMapa, equipaDoBloco, listarPrioridades, opcoesDoCatalogo } from '@/lib/consultas';
import { podeMarcar } from '@/lib/acesso';
import { contexto } from '@/lib/contexto';
import { diasEntre, hoje, somarDias } from '@/lib/util';

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DIAS = 366;

export default async function Sessoes({
  searchParams,
}: {
  searchParams: Promise<{ bloco?: string; de?: string; ate?: string; marcadas?: string; proposta?: string }>;
}) {
  const sp = await searchParams;
  const { user, bloco } = await contexto(sp.bloco);

  if (!bloco) {
    return null;
  }

  const de = sp.de && DATA.test(sp.de) ? sp.de : hoje();
  let ate = sp.ate && DATA.test(sp.ate) && sp.ate >= de ? sp.ate : somarDias(de, 90);

  if (diasEntre(de, ate) > MAX_DIAS) {
    ate = somarDias(de, MAX_DIAS);
  }

  const soMarcadas = sp.marcadas === '1';

  const [mapa, equipa, prioridades, opcoes] = await Promise.all([
    dadosMapa(bloco.id, de, ate, bloco.perfil, user.id, soMarcadas),
    equipaDoBloco(bloco.id),
    listarPrioridades(),
    opcoesDoCatalogo(),
  ]);

  const gere = bloco.perfil === 'coordenacao' || bloco.perfil === 'admin';
  const q = (dias: number) => `/mapa?bloco=${bloco.id}&de=${hoje()}&ate=${somarDias(hoje(), dias)}${soMarcadas ? '&marcadas=1' : ''}`;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Sessões · {bloco.nome}</h1>
        {podeMarcar(bloco.perfil) && (
          <Link
            href={`/propostas/nova?bloco=${bloco.id}&agendar=1`}
            className="rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            + Adicionar proposta
          </Link>
        )}
      </div>

      <form className="flex flex-wrap items-end gap-3 rounded border border-gray-200 bg-white p-3 text-sm">
        <input type="hidden" name="bloco" value={bloco.id} />
        {sp.proposta && <input type="hidden" name="proposta" value={sp.proposta} />}
        <label className="text-xs text-gray-600">
          De
          <input type="date" name="de" defaultValue={de} className="block rounded border border-gray-300 px-2 py-1 text-sm" />
        </label>
        <label className="text-xs text-gray-600">
          Até
          <input type="date" name="ate" defaultValue={ate} className="block rounded border border-gray-300 px-2 py-1 text-sm" />
        </label>
        <label className="flex items-center gap-1 pb-1">
          <input type="checkbox" name="marcadas" value="1" defaultChecked={soMarcadas} />
          Só com doentes marcados
        </label>
        <button className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-50">Filtrar</button>
        <span className="flex gap-3 pb-1 text-indigo-600">
          <Link href={q(7)} className="hover:underline">
            7 dias
          </Link>
          <Link href={q(28)} className="hover:underline">
            4 semanas
          </Link>
          <Link href={q(90)} className="hover:underline">
            3 meses
          </Link>
        </span>
      </form>

      {gere && <NovaSessao blocoId={bloco.id} equipa={equipa} />}

      <ListaSessoes
        sessoes={mapa.sessoes}
        emLista={mapa.emLista}
        perfil={bloco.perfil}
        propostaInicial={sp.proposta ? Number(sp.proposta) : null}
        hoje={hoje()}
        equipa={equipa}
        origens={opcoes.origens}
        prioridades={prioridades}
        opcoes={opcoes}
      />
    </>
  );
}
