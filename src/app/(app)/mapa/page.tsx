import { Filter } from 'lucide-react';
import Link from 'next/link';
import ListaSessoes from '@/components/ListaSessoes';
import NovaSessao from '@/components/NovaSessao';
import PermissaoNegada from '@/components/PermissaoNegada';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { anestesistasDoBloco, dadosMapa, diasPassados, equipaDoBloco, listarPrioridades, opcoesDoCatalogo, sessoesAbertasDoBloco } from '@/lib/consultas';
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

  if (bloco.perfil === 'secretariado') {
    return <PermissaoNegada descricao="O secretariado trabalha no mapa mensal." />;
  }

  const de = sp.de && DATA.test(sp.de) ? sp.de : hoje();
  let ate = sp.ate && DATA.test(sp.ate) && sp.ate >= de ? sp.ate : somarDias(de, 90);

  if (diasEntre(de, ate) > MAX_DIAS) {
    ate = somarDias(de, MAX_DIAS);
  }

  const soMarcadas = sp.marcadas === '1';

  const [mapa, equipa, anestesistas, prioridades, opcoes, sessoesAbertas, passados] = await Promise.all([
    dadosMapa(bloco.id, de, ate, bloco.perfil, user.id, soMarcadas),
    equipaDoBloco(bloco.id),
    anestesistasDoBloco(bloco.id),
    listarPrioridades(),
    opcoesDoCatalogo(),
    sessoesAbertasDoBloco(bloco.id),
    diasPassados(bloco.id),
  ]);

  const gere = bloco.perfil === 'coordenacao' || bloco.perfil === 'admin';
  const atalho = (dias: number) => `/mapa?bloco=${bloco.id}&de=${hoje()}&ate=${somarDias(hoje(), dias)}${soMarcadas ? '&marcadas=1' : ''}`;

  return (
    <>
      <PageHeader titulo="Sessões" descricao={`${bloco.nome} · sessões operatórias e doentes marcados.`}>
        {gere && <NovaSessao blocoId={bloco.id} equipa={equipa} anestesistas={anestesistas} />}
      </PageHeader>

      <Card className="p-3">
        <form className="flex flex-wrap items-end gap-3 text-sm">
          <input type="hidden" name="bloco" value={bloco.id} />
          {sp.proposta && <input type="hidden" name="proposta" value={sp.proposta} />}
          <label className="space-y-1 text-xs font-medium text-muted-foreground">
            De
            <Input type="date" name="de" defaultValue={de} className="w-40 text-sm text-foreground" />
          </label>
          <label className="space-y-1 text-xs font-medium text-muted-foreground">
            Até
            <Input type="date" name="ate" defaultValue={ate} className="w-40 text-sm text-foreground" />
          </label>
          <label className="flex h-9 items-center gap-2">
            <input type="checkbox" name="marcadas" value="1" defaultChecked={soMarcadas} className="size-4 accent-[var(--primary)]" />
            Só com doentes marcados
          </label>
          <Button type="submit" variant="outline">
            <Filter />
            Filtrar
          </Button>
          <span className="ml-auto flex items-center gap-1">
            {[
              { dias: 7, rotulo: '7 dias' },
              { dias: 28, rotulo: '4 semanas' },
              { dias: 90, rotulo: '3 meses' },
            ].map((a) => (
              <Button key={a.dias} asChild variant="ghost" size="sm">
                <Link href={atalho(a.dias)}>{a.rotulo}</Link>
              </Button>
            ))}
          </span>
        </form>
      </Card>

      <ListaSessoes
        sessoes={mapa.sessoes}
        emLista={mapa.emLista}
        perfil={bloco.perfil}
        blocoId={bloco.id}
        meuId={user.id}
        sessoesAbertas={sessoesAbertas}
        diasPassados={passados}
        propostaInicial={sp.proposta ? Number(sp.proposta) : null}
        hoje={hoje()}
        equipa={equipa}
        anestesistas={anestesistas}
        origens={opcoes.origens}
        prioridades={prioridades}
        opcoes={opcoes}
      />
    </>
  );
}
