import { Suspense } from 'react';
import AppShell from '@/components/shell/AppShell';
import { blocosDoUtilizador } from '@/lib/acesso';
import { exigeUtilizador } from '@/lib/auth';
import { avisosNaoLidos } from '@/lib/consultas';

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const user = await exigeUtilizador();
  const [blocos, avisos] = await Promise.all([blocosDoUtilizador(user.id), avisosNaoLidos(user.id)]);

  return (
    <Suspense>
      <AppShell user={{ nome: user.nome, email: user.email }} admin={user.isAdmin} blocos={blocos} avisos={avisos}>
        {blocos.length === 0 && !user.isAdmin ? (
          <p className="text-muted-foreground">Ainda não tem acesso a nenhum bloco. Peça à coordenação para o atribuir.</p>
        ) : (
          children
        )}
      </AppShell>
    </Suspense>
  );
}
