import Link from 'next/link';
import { dadosMes } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';
import { hoje, segundaDaSemana, somarDias } from '@/lib/util';

const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const COR_ESTADO: Record<string, string> = {
  aberta: 'bg-indigo-50 border-indigo-200 text-indigo-900',
  libertada: 'bg-gray-50 border-gray-200 text-gray-500',
  fechada: 'bg-gray-100 border-gray-300 text-gray-500',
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
  const hojeStr = hoje();
  const [ano, nMes] = mes.split('-').map(Number);
  const q = (m: string) => `/mapa/mensal?bloco=${bloco.id}&mes=${m}`;

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">
          Mapa mensal · {bloco.nome} · {MESES[nMes - 1]} {ano}
        </h1>
        <div className="flex gap-3 text-sm">
          <Link href={q(mesRelativo(mes, -1))} className="text-indigo-600 hover:underline">
            ← Anterior
          </Link>
          <Link href={q(hoje().slice(0, 7))} className="text-indigo-600 hover:underline">
            Hoje
          </Link>
          <Link href={q(mesRelativo(mes, 1))} className="text-indigo-600 hover:underline">
            Seguinte →
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="grid grid-cols-7 min-w-[48rem] border-l border-t border-gray-200 bg-white text-xs">
          {DIAS.map((d) => (
            <div key={d} className="border-r border-b border-gray-200 bg-gray-50 px-2 py-1 font-medium text-gray-600">
              {d}
            </div>
          ))}

          {Array.from({ length: semanas * 7 }, (_, i) => {
            const data = somarDias(inicioGrelha, i);
            const doMes = data.startsWith(mes);
            const doDia = sessoes.filter((s) => s.data === data);

            return (
              <div key={data} className={'border-r border-b border-gray-200 min-h-24 p-1 space-y-1 ' + (doMes ? '' : 'bg-gray-50/60')}>
                <Link
                  href={`/mapa?bloco=${bloco.id}&de=${data}&ate=${data}`}
                  className={
                    'inline-block px-1 rounded hover:underline ' +
                    (data === hojeStr ? 'bg-indigo-600 text-white' : doMes ? 'text-gray-700' : 'text-gray-400')
                  }
                >
                  {Number(data.slice(8))}
                </Link>

                {doDia.map((s) => (
                  <Link
                    key={s.id}
                    href={`/mapa?bloco=${bloco.id}&de=${data}&ate=${data}`}
                    className={'block rounded border px-1 py-0.5 leading-tight hover:brightness-95 ' + (COR_ESTADO[s.estado] ?? COR_ESTADO.aberta)}
                  >
                    <div className="font-medium tabular-nums">
                      {s.inicio}–{s.fim}
                    </div>
                    <div className="truncate">{s.cirurgiao}</div>
                    <div className="tabular-nums">
                      {s.doentes} {s.doentes === 1 ? 'doente' : 'doentes'} · {s.duracaoUsadaMin}/{s.duracaoSessaoMin} min
                    </div>
                  </Link>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
