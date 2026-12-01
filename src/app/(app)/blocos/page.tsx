import GestaoBlocos from '@/components/GestaoBlocos';
import { exigeAdmin } from '@/lib/auth';
import { listarBlocosCompleto } from '@/lib/blocos';

export default async function Blocos() {
  await exigeAdmin();
  const blocos = await listarBlocosCompleto();

  return (
    <>
      <h1 className="text-xl font-semibold">Blocos</h1>
      <GestaoBlocos blocos={blocos} />
    </>
  );
}
