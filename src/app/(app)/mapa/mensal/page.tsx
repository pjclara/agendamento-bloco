import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import CalendarioMensal from '@/components/CalendarioMensal';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { dadosMes, equipaDoBloco, listarPrioridades, opcoesDoCatalogo } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';
import { hoje, segundaDaSemana, somarDias } from '@/lib/util';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

/** Mês AAAA-MM válido, ou o atual. */
function mesValido(m?: string): string {
  return m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : hoje().slice(0, 7);
}

function mesRelativo(mes: string, delta: number): string {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

export default async function MapaMensal({ searchParams }: { searchParams: Promise<{ bloco?: string; mes?: string }> }) {
  const sp = await searchParams;
  const { user, bloco } = await contexto(sp.bloco);

  if (!bloco) {
    return null;
  }

  const mes = mesValido(sp.mes);
  const primeiro = `${mes}-01`;
  const ultimo = somarDias(`${mesRelativo(mes, 1)}-01`, -1);
  const inicioGrelha = segundaDaSemana(primeiro);
  const semanas = Math.ceil((new Date(`${ultimo}T00:00:00Z`).getTime() - new Date(`${inicioGrelha}T00:00:00Z`).getTime()) / 86_400_000 / 7 + 1 / 7);

  const [sessoes, equipa, prioridades, opcoes] = await Promise.all([
    dadosMes(bloco.id, inicioGrelha, somarDias(inicioGrelha, semanas * 7 - 1), bloco.perfil, user.id),
    equipaDoBloco(bloco.id),
    listarPrioridades(),
    opcoesDoCatalogo(),
  ]);
  const doMesTodas = sessoes.filter((s) => s.data.startsWith(mes));
  const totalDoentes = doMesTodas.reduce((t, s) => t + s.doentes, 0);
  const hojeStr = hoje();
  const [ano, nMes] = mes.split('-').map(Number);
  const q = (m: string) => `/mapa/mensal?bloco=${bloco.id}&mes=${m}`;

  return (
    <>
      <PageHeader titulo={`${MESES[nMes - 1]} ${ano}`} descricao={`${bloco.nome} · ${doMesTodas.length} ${doMesTodas.length === 1 ? 'sessão' : 'sessões'} e ${totalDoentes} ${totalDoentes === 1 ? 'doente marcado' : 'doentes marcados'} no mês.`}>
        <Button asChild variant="outline" size="icon" aria-label="Mês anterior">
          <Link href={q(mesRelativo(mes, -1))}>
            <ChevronLeft />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={q(hoje().slice(0, 7))}>Hoje</Link>
        </Button>
        <Button asChild variant="outline" size="icon" aria-label="Mês seguinte">
          <Link href={q(mesRelativo(mes, 1))}>
            <ChevronRight />
          </Link>
        </Button>
      </PageHeader>

      <CalendarioMensal sessoes={sessoes} mes={mes} inicioGrelha={inicioGrelha} semanas={semanas} hoje={hojeStr} blocoId={bloco.id} podeDecidir={['admin', 'coordenacao', 'secretariado'].includes(bloco.perfil)} soMapaMensal={bloco.perfil === 'secretariado'} equipa={equipa} prioridades={prioridades} opcoes={opcoes} />
    </>
  );
}
