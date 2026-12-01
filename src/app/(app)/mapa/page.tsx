import Link from 'next/link';
import MapaSemanal from '@/components/MapaSemanal';
import NovaSessao from '@/components/NovaSessao';
import { dadosMapa, equipaDoBloco, listarPrioridades, opcoesDoCatalogo } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';
import { ORIGENS } from '@/lib/dominio';
import { hoje, segundaDaSemana, somarDias } from '@/lib/util';

export default async function Mapa({
  searchParams,
}: {
  searchParams: Promise<{ bloco?: string; semana?: string; proposta?: string }>;
}) {
  const sp = await searchParams;
  const { user, bloco } = await contexto(sp.bloco);

  if (!bloco) {
    return null;
  }

  const segunda = segundaDaSemana(sp.semana ?? hoje());
  const [mapa, equipa, prioridades, opcoes] = await Promise.all([
    dadosMapa(bloco.id, segunda, bloco.perfil, user.id),
    equipaDoBloco(bloco.id),
    listarPrioridades(),
    opcoesDoCatalogo(),
  ]);
  const gere = bloco.perfil === 'coordenacao' || bloco.perfil === 'admin';
  const q = (semana: string) => `/mapa?bloco=${bloco.id}&semana=${semana}`;

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">
          Mapa · {bloco.nome} · semana de {segunda}
        </h1>
        <div className="flex gap-3 text-sm">
          <Link href={q(somarDias(segunda, -7))} className="text-indigo-600 hover:underline">
            ← Anterior
          </Link>
          <Link href={q(segundaDaSemana(hoje()))} className="text-indigo-600 hover:underline">
            Hoje
          </Link>
          <Link href={q(somarDias(segunda, 7))} className="text-indigo-600 hover:underline">
            Seguinte →
          </Link>
        </div>
      </div>

      {gere && <NovaSessao blocoId={bloco.id} equipa={equipa} />}

      <MapaSemanal
        sessoes={mapa.sessoes}
        emLista={mapa.emLista}
        perfil={bloco.perfil}
        propostaInicial={sp.proposta ? Number(sp.proposta) : null}
        equipa={equipa}
        origens={ORIGENS}
        prioridades={prioridades}
        opcoes={opcoes}
      />
    </>
  );
}
