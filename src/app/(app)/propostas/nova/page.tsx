import FormProposta from '@/components/FormProposta';
import PermissaoNegada from '@/components/PermissaoNegada';
import { PageHeader } from '@/components/ui/page-header';
import { equipaDoBloco, listarPrioridades, opcoesDoCatalogo, sessoesAbertasDoBloco } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';

export default async function NovaProposta({ searchParams }: { searchParams: Promise<{ bloco?: string; agendar?: string }> }) {
  const sp = await searchParams;
  const { bloco, user } = await contexto(sp.bloco);

  if (!bloco) {
    return null;
  }

  if (!['cirurgiao', 'coordenacao', 'admin'].includes(bloco.perfil)) {
    return <PermissaoNegada descricao="Só cirurgiões e coordenação podem registar propostas." />;
  }

  const [opcoes, prioridades, equipa, sessoes] = await Promise.all([opcoesDoCatalogo(), listarPrioridades(), equipaDoBloco(bloco.id), sessoesAbertasDoBloco(bloco.id)]);

  return (
    <>
      <PageHeader titulo="Nova proposta cirúrgica" descricao={`${bloco.nome} · regista o doente na lista de espera.`} />
      <FormProposta blocoId={bloco.id} equipa={equipa} meuId={user.id} sessoes={sessoes} agendar={sp.agendar === '1'} origens={opcoes.origens} prioridades={prioridades} opcoes={opcoes} />
    </>
  );
}
