import { blocosDoUtilizador, escolherBloco, type BlocoAcesso } from './acesso';
import { exigeUtilizador, type Utilizador } from './auth';

export type Contexto = { user: Utilizador; blocos: BlocoAcesso[]; bloco: BlocoAcesso | null };

/** Utilizador autenticado, blocos acessíveis e bloco escolhido (?bloco=ID). */
export async function contexto(blocoPedido?: string): Promise<Contexto> {
  const user = await exigeUtilizador();
  const blocos = await blocosDoUtilizador(user.id);

  return { user, blocos, bloco: escolherBloco(blocos, blocoPedido) };
}
