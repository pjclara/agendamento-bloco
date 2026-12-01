import { Suspense } from 'react';
import Cabecalho from '@/components/Cabecalho';
import { blocosDoUtilizador } from '@/lib/acesso';
import { exigeUtilizador } from '@/lib/auth';
import { avisosNaoLidos } from '@/lib/consultas';

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const user = await exigeUtilizador();
  const [blocos, avisos] = await Promise.all([blocosDoUtilizador(user.id), avisosNaoLidos(user.id)]);

  return (
    <>
      <Suspense>
        <Cabecalho blocos={blocos} avisos={avisos} nome={user.nome} admin={user.isAdmin} />
      </Suspense>
      <main className="max-w-7xl mx-auto p-4 space-y-4">
        {blocos.length === 0 && !user.isAdmin ? (
          <p className="text-gray-600">Ainda não tem acesso a nenhum bloco. Peça à coordenação para o atribuir.</p>
        ) : (
          children
        )}
      </main>
    </>
  );
}
