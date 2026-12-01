import MinhaConta from '@/components/MinhaConta';
import { exigeUtilizador } from '@/lib/auth';

export default async function Conta() {
  const u = await exigeUtilizador();

  return (
    <>
      <h1 className="text-xl font-semibold">A minha conta</h1>
      <MinhaConta nome={u.nome} email={u.email} />
    </>
  );
}
