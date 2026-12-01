import GestaoUtilizadores from '@/components/GestaoUtilizadores';
import { exigeAdmin } from '@/lib/auth';
import { listarBlocos, listarUtilizadores, PERFIS } from '@/lib/utilizadores';

export default async function Utilizadores() {
  const admin = await exigeAdmin();
  const [utilizadores, blocos] = await Promise.all([listarUtilizadores(), listarBlocos()]);

  return (
    <>
      <h1 className="text-xl font-semibold">Utilizadores</h1>
      <GestaoUtilizadores utilizadores={utilizadores} blocos={blocos} perfis={[...PERFIS]} euId={admin.id} />
    </>
  );
}
