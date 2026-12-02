import FormProposta from '@/components/FormProposta';
import { listarPrioridades, opcoesDoCatalogo } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';

export default async function NovaProposta({ searchParams }: { searchParams: Promise<{ bloco?: string; agendar?: string }> }) {
  const sp = await searchParams;
  const { bloco } = await contexto(sp.bloco);

  if (!bloco) {
    return null;
  }

  if (!['cirurgiao', 'coordenacao', 'admin'].includes(bloco.perfil)) {
    return <p className="text-gray-600">Só cirurgiões e coordenação podem registar propostas.</p>;
  }

  const opcoes = await opcoesDoCatalogo();

  return (
    <>
      <h1 className="text-xl font-semibold">Nova proposta cirúrgica · {bloco.nome}</h1>
      <FormProposta blocoId={bloco.id} agendar={sp.agendar === '1'} origens={opcoes.origens} prioridades={await listarPrioridades()} opcoes={opcoes} />
    </>
  );
}
