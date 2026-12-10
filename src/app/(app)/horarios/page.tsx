import Horarios from '@/components/Horarios';
import PermissaoNegada from '@/components/PermissaoNegada';
import { anestesistasDoBloco, equipaDoBloco, horarios } from '@/lib/consultas';
import { contexto } from '@/lib/contexto';

export default async function PaginaHorarios({ searchParams }: { searchParams: Promise<{ bloco?: string }> }) {
  const { bloco } = await contexto((await searchParams).bloco);

  if (!bloco) {
    return null;
  }

  if (!['coordenacao', 'admin'].includes(bloco.perfil)) {
    return <PermissaoNegada descricao="Só a coordenação programa os horários." />;
  }

  const [lista, equipa, anestesistas] = await Promise.all([horarios(bloco.id), equipaDoBloco(bloco.id), anestesistasDoBloco(bloco.id)]);

  return <Horarios blocoId={bloco.id} nomeBloco={bloco.nome} horarios={lista} equipa={equipa} anestesistas={anestesistas} />;
}
