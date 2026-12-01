import Horarios from '@/components/Horarios';
import { equipaDoBloco, horarios } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';

export default async function PaginaHorarios({ searchParams }: { searchParams: Promise<{ bloco?: string }> }) {
  const { bloco } = await contexto((await searchParams).bloco);

  if (!bloco) {
    return null;
  }

  if (!['coordenacao', 'admin'].includes(bloco.perfil)) {
    return <p className="text-gray-600">Só a coordenação programa os horários.</p>;
  }

  const [lista, equipa] = await Promise.all([horarios(bloco.id), equipaDoBloco(bloco.id)]);

  return (
    <>
      <h1 className="text-xl font-semibold">Horários semanais · {bloco.nome}</h1>
      <Horarios blocoId={bloco.id} horarios={lista} equipa={equipa} />
    </>
  );
}
