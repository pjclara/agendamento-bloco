import FormProposta from '@/components/FormProposta';
import { listarPrioridades, opcoesDoCatalogo } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';
import { ORIGENS } from '@/lib/dominio';

export default async function NovaProposta({ searchParams }: { searchParams: Promise<{ bloco?: string }> }) {
  const { bloco } = await contexto((await searchParams).bloco);

  if (!bloco) {
    return null;
  }

  if (!['cirurgiao', 'coordenacao', 'admin'].includes(bloco.perfil)) {
    return <p className="text-gray-600">Só cirurgiões e coordenação podem registar propostas.</p>;
  }

  return (
    <>
      <h1 className="text-xl font-semibold">Nova proposta cirúrgica · {bloco.nome}</h1>
      <FormProposta blocoId={bloco.id} origens={ORIGENS} prioridades={await listarPrioridades()} opcoes={await opcoesDoCatalogo()} />
    </>
  );
}
