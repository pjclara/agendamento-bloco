import GestaoBlocos from '@/components/GestaoBlocos';
import { exigeAdmin } from '@/lib/auth';
import { listarBlocosCompleto } from '@/lib/blocos';

export default async function Blocos() {
  await exigeAdmin();

  return <GestaoBlocos blocos={await listarBlocosCompleto()} />;
}
