import { CalendarClock, ClipboardList, Hourglass, Siren } from 'lucide-react';
import { redirect } from 'next/navigation';
import ListaEsperaTabela from '@/components/ListaEsperaTabela';
import NovaPropostaModal from '@/components/NovaPropostaModal';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { podeDecidir, podeMarcar } from '@/lib/acesso';
import { equipaDoBloco, listaEspera, listarPrioridades, opcoesDoCatalogo, sessoesAbertasDoBloco } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';

export default async function ListaEspera({ searchParams }: { searchParams: Promise<{ bloco?: string; q?: string }> }) {
  const sp = await searchParams;
  const { bloco, user } = await contexto(sp.bloco);

  if (!bloco) {
    if (user.isAdmin) {
      redirect('/utilizadores');
    }

    return null;
  }

  const [completa, prioridades, opcoes, equipa, sessoesAbertas] = await Promise.all([
    listaEspera(bloco.id),
    listarPrioridades(),
    opcoesDoCatalogo(),
    equipaDoBloco(bloco.id),
    sessoesAbertasDoBloco(bloco.id),
  ]);
  const q = (sp.q ?? '').trim();
  const pesquisa = q.toLowerCase();
  const lista = pesquisa
    ? completa.filter((p) => [p.doente, p.processo, p.patologia, p.intervencao, p.cirurgiao, p.origem].some((v) => v.toLowerCase().includes(pesquisa)))
    : completa;

  const retira = (cirurgiaoId: number) => podeDecidir(bloco.perfil) || (bloco.perfil === 'cirurgiao' && cirurgiaoId === user.id);
  const linhas = lista.map((p) => ({ ...p, gere: retira(p.cirurgiaoId) }));

  // Indicadores sobre a lista inteira do bloco (não mudam com a pesquisa).
  const urgentes = completa.filter((p) => p.prioridade === 'Urgente').length;
  const media = completa.length ? Math.round(completa.reduce((t, p) => t + p.diasEmLista, 0) / completa.length) : 0;
  const maisAntigo = completa.reduce((m, p) => Math.max(m, p.diasEmLista), 0);

  return (
    <>
      <PageHeader titulo="Lista de espera" descricao={`${bloco.nome} · doentes propostos para cirurgia, por prioridade e antiguidade.`}>
        {podeMarcar(bloco.perfil) && <NovaPropostaModal blocoId={bloco.id} equipa={equipa} meuId={user.id} sessoes={sessoesAbertas} origens={opcoes.origens} prioridades={prioridades} opcoes={opcoes} />}
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard rotulo="Em lista" valor={completa.length} icone={ClipboardList} />
        <StatCard rotulo="Urgentes" valor={urgentes} icone={Siren} tom={urgentes > 0 ? 'destructive' : 'default'} />
        <StatCard rotulo="Espera média" valor={`${media} d`} icone={Hourglass} />
        <StatCard rotulo="Mais antigo" valor={`${maisAntigo} d`} icone={CalendarClock} tom={maisAntigo > 90 ? 'warning' : 'default'} />
      </div>

      <ListaEsperaTabela
        linhas={linhas}
        total={completa.length}
        pesquisa={q}
        blocoId={bloco.id}
        agendar={podeMarcar(bloco.perfil)}
        equipa={equipa}
        origens={opcoes.origens}
        prioridades={prioridades}
        opcoes={opcoes}
      />
    </>
  );
}
