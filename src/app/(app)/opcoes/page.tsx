import GestaoOpcoes from '@/components/GestaoOpcoes';
import { exigeAdmin } from '@/lib/auth';
import { listarOpcoes } from '@/lib/opcoes';

export default async function Opcoes() {
  await exigeAdmin();

  return <GestaoOpcoes opcoes={await listarOpcoes()} />;
}
