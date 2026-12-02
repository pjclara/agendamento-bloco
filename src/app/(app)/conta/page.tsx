import MinhaConta from '@/components/MinhaConta';
import { exigeUtilizador } from '@/lib/auth';

export default async function Conta() {
  const u = await exigeUtilizador();

  return <MinhaConta nome={u.nome} email={u.email} />;
}
