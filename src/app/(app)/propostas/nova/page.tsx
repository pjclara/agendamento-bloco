import FormProposta from '@/components/FormProposta';
import PermissaoNegada from '@/components/PermissaoNegada';
import { PageHeader } from '@/components/ui/page-header';
import { listarPrioridades, opcoesDoCatalogo } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';

export default async function NovaProposta({ searchParams }: { searchParams: Promise<{ bloco?: string; agendar?: string }> }) {
  const sp = await searchParams;
  const { bloco } = await contexto(sp.bloco);

  if (!bloco) {
    return null;
  }

  if (!['cirurgiao', 'coordenacao', 'admin'].includes(bloco.perfil)) {
    return <PermissaoNegada descricao="Só cirurgiões e coordenação podem registar propostas." />;
  }

  const [opcoes, prioridades] = await Promise.all([opcoesDoCatalogo(), listarPrioridades()]);

  return (
    <>
      <PageHeader titulo="Nova proposta cirúrgica" descricao={`${bloco.nome} · regista o doente na lista de espera.`} />
      <FormProposta blocoId={bloco.id} agendar={sp.agendar === '1'} origens={opcoes.origens} prioridades={prioridades} opcoes={opcoes} />
    </>
  );
}
