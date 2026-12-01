import GestaoOpcoes from '@/components/GestaoOpcoes';
import { exigeAdmin } from '@/lib/auth';
import { listarOpcoes } from '@/lib/opcoes';

export default async function Opcoes() {
  await exigeAdmin();
  const opcoes = await listarOpcoes();

  return (
    <>
      <h1 className="text-xl font-semibold">Patologias e intervenções</h1>
      <GestaoOpcoes opcoes={opcoes} />
    </>
  );
}
