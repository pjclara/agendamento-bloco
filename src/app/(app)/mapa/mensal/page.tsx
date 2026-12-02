import { CalendarDays, ChevronLeft, ChevronRight, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { cn } from '@/lib/cn';
import { dadosMes } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';
import { hoje, segundaDaSemana, somarDias } from '@/lib/util';

const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const ESTADO: Record<string, string> = {
  aberta: 'border-primary/30 bg-accent text-accent-foreground',
  libertada: 'border-border bg-muted text-muted-foreground',
  fechada: 'border-border bg-muted text-muted-foreground',
};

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
  const { bloco } = await contexto(sp.bloco);

  if (!bloco) {
    return null;
  }

  const mes = mesValido(sp.mes);
  const primeiro = `${mes}-01`;
  const ultimo = somarDias(`${mesRelativo(mes, 1)}-01`, -1);
  const inicioGrelha = segundaDaSemana(primeiro);
  const semanas = Math.ceil((new Date(`${ultimo}T00:00:00Z`).getTime() - new Date(`${inicioGrelha}T00:00:00Z`).getTime()) / 86_400_000 / 7 + 1 / 7);

  const sessoes = await dadosMes(bloco.id, inicioGrelha, somarDias(inicioGrelha, semanas * 7 - 1));
  const doMesTodas = sessoes.filter((s) => s.data.startsWith(mes));
  const totalDoentes = doMesTodas.reduce((t, s) => t + s.doentes, 0);
  const hojeStr = hoje();
  const [ano, nMes] = mes.split('-').map(Number);
  const q = (m: string) => `/mapa/mensal?bloco=${bloco.id}&mes=${m}`;
  const ligacao = (data: string) => `/mapa?bloco=${bloco.id}&de=${data}&ate=${data}`;
  const diasComSessoes = [...new Set(doMesTodas.map((s) => s.data))];

  const sessaoChip = (s: (typeof sessoes)[number], data: string) => (
    <Link
      key={s.id}
      href={ligacao(data)}
      className={cn('block rounded-md border px-1.5 py-1 leading-tight transition-colors hover:brightness-95', ESTADO[s.estado] ?? ESTADO.aberta)}
    >
      <div className="font-medium tabular-nums">
        {s.inicio}–{s.fim}
      </div>
      <div className="truncate opacity-80">{s.cirurgiao}</div>
      <div className="tabular-nums opacity-80">
        {s.doentes} {s.doentes === 1 ? 'doente' : 'doentes'} · {s.duracaoUsadaMin}/{s.duracaoSessaoMin} min
      </div>
    </Link>
  );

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

      {/* Ecrãs largos: calendário */}
      <Card className="hidden overflow-hidden md:block">
        <div className="grid grid-cols-7 border-b bg-muted/60 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {DIAS.map((d) => (
            <div key={d} className="px-2 py-2">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 text-xs">
          {Array.from({ length: semanas * 7 }, (_, i) => {
            const data = somarDias(inicioGrelha, i);
            const doMes = data.startsWith(mes);
            const doDia = sessoes.filter((s) => s.data === data);

            return (
              <div key={data} className={cn('min-h-28 space-y-1 border-b border-r p-1.5 [&:nth-child(7n)]:border-r-0', !doMes && 'bg-muted/40')}>
                <Link
                  href={ligacao(data)}
                  aria-label={`Ver sessões de ${data}`}
                  className={cn(
                    'inline-grid size-6 place-items-center rounded-full text-xs tabular-nums hover:bg-muted',
                    data === hojeStr ? 'bg-primary font-semibold text-primary-foreground hover:bg-primary' : doMes ? 'font-medium' : 'text-muted-foreground',
                  )}
                >
                  {Number(data.slice(8))}
                </Link>
                {doDia.map((s) => sessaoChip(s, data))}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Telemóvel: agenda por dia */}
      <div className="space-y-3 md:hidden">
        {diasComSessoes.length === 0 ? (
          <EmptyState icon={CalendarDays} titulo="Sem sessões neste mês" descricao="Mude de mês ou gere sessões a partir dos horários." />
        ) : (
          diasComSessoes.map((data) => (
            <Card key={data} className="overflow-hidden">
              <Link href={ligacao(data)} className="flex items-center justify-between border-b bg-muted/60 px-3 py-2 text-sm font-medium first-letter:uppercase">
                {new Date(data + 'T12:00:00').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' })}
                {data === hojeStr && <Badge>hoje</Badge>}
              </Link>
              <div className="space-y-2 p-2 text-xs">
                {doMesTodas
                  .filter((s) => s.data === data)
                  .map((s) => (
                    <div key={s.id}>{sessaoChip(s, data)}</div>
                  ))}
              </div>
            </Card>
          ))
        )}
      </div>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded border border-primary/30 bg-accent" /> Sessão aberta
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded border bg-muted" /> Libertada ou fechada
        </span>
        <span className="flex items-center gap-1.5">
          <Stethoscope className="size-3" /> Clique num dia ou sessão para ver o detalhe e marcar doentes.
        </span>
      </p>
    </>
  );
}
