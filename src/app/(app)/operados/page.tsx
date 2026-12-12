import { CalendarCheck, CalendarDays, Filter, Stethoscope, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import OperadosTabela from '@/components/OperadosTabela';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { anestesistasDoBloco, equipaDoBloco, listaOperados, opcoesDoCatalogo } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';
import { diasEntre, hoje, somarDias } from '@/lib/util';

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DIAS = 3660;

export default async function Operados({ searchParams }: { searchParams: Promise<{ bloco?: string; de?: string; ate?: string }> }) {
  const sp = await searchParams;
  const { bloco } = await contexto(sp.bloco);

  if (!bloco) {
    return null;
  }

  const ate = sp.ate && DATA.test(sp.ate) ? sp.ate : hoje();
  let de = sp.de && DATA.test(sp.de) && sp.de <= ate ? sp.de : somarDias(ate, -90);

  if (diasEntre(de, ate) > MAX_DIAS) {
    de = somarDias(ate, -MAX_DIAS);
  }

  const [linhas, equipa, anestesistas, opcoes] = await Promise.all([listaOperados(bloco.id, de, ate), equipaDoBloco(bloco.id), anestesistasDoBloco(bloco.id), opcoesDoCatalogo()]);
  const podeEditar = ['cirurgiao', 'coordenacao', 'secretariado', 'admin'].includes(bloco.perfil);
  const diasComCirurgias = new Set(linhas.map((l) => l.data)).size;
  const media = diasComCirurgias ? (linhas.length / diasComCirurgias).toFixed(1).replace('.', ',') : '0';
  const cirurgioes = new Set(linhas.map((l) => l.cirurgiao).filter(Boolean)).size;
  const atalho = (dias: number) => `/operados?bloco=${bloco.id}&de=${somarDias(hoje(), -dias)}&ate=${hoje()}`;

  return (
    <>
      <PageHeader titulo="Doentes operados" descricao={`${bloco.nome} · cirurgias confirmadas, com a equipa e a intervenção realizadas.`} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard rotulo="Operados no período" valor={linhas.length} icone={CalendarCheck} />
        <StatCard rotulo="Dias com cirurgias" valor={diasComCirurgias} icone={CalendarDays} />
        <StatCard rotulo="Média por dia" valor={media} icone={TrendingUp} />
        <StatCard rotulo="Cirurgiões" valor={cirurgioes} icone={Stethoscope} />
      </div>

      <Card className="p-3">
        <form className="flex flex-wrap items-end gap-3 text-sm">
          <input type="hidden" name="bloco" value={bloco.id} />
          <label className="space-y-1 text-xs font-medium text-muted-foreground">
            De
            <Input type="date" name="de" defaultValue={de} className="w-40 text-sm text-foreground" />
          </label>
          <label className="space-y-1 text-xs font-medium text-muted-foreground">
            Até
            <Input type="date" name="ate" defaultValue={ate} className="w-40 text-sm text-foreground" />
          </label>
          <Button type="submit" variant="outline">
            <Filter />
            Filtrar
          </Button>
          <span className="ml-auto flex items-center gap-1">
            {[
              { dias: 30, rotulo: '30 dias' },
              { dias: 90, rotulo: '3 meses' },
              { dias: 365, rotulo: '1 ano' },
            ].map((a) => (
              <Button key={a.dias} asChild variant="ghost" size="sm">
                <Link href={atalho(a.dias)}>{a.rotulo}</Link>
              </Button>
            ))}
          </span>
        </form>
      </Card>

      <OperadosTabela linhas={linhas} podeEditar={podeEditar} equipa={equipa} anestesistas={anestesistas} intervencoes={opcoes.intervencoes} patologias={opcoes.patologias} />
    </>
  );
}
