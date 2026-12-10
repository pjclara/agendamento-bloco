import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { blocos, blocoUtilizador } from '@/db/schema';
import { ErroNegocio } from './util';

export type Perfil = 'cirurgiao' | 'secretariado' | 'coordenacao' | 'enfermagem' | 'anestesista' | 'admin';

export type BlocoAcesso = { id: number; nome: string; perfil: Perfil };

/** Blocos a que o utilizador tem acesso, com o seu perfil em cada um. */
export async function blocosDoUtilizador(userId: number): Promise<BlocoAcesso[]> {
  const linhas = await db
    .select({ id: blocos.id, nome: blocos.nome, perfil: blocoUtilizador.perfil })
    .from(blocos)
    .innerJoin(blocoUtilizador, eq(blocoUtilizador.blocoId, blocos.id))
    .where(eq(blocoUtilizador.userId, userId))
    .orderBy(asc(blocos.nome));

  // o Bloco Sanfil é o principal: fica primeiro e, por isso, é o escolhido por defeito
  return (linhas as BlocoAcesso[]).sort((a, b) => Number(/sanfil/i.test(b.nome)) - Number(/sanfil/i.test(a.nome)) || a.nome.localeCompare(b.nome));
}

export async function perfilNoBloco(userId: number, blocoId: number): Promise<Perfil | null> {
  const [l] = await db
    .select({ perfil: blocoUtilizador.perfil })
    .from(blocoUtilizador)
    .where(and(eq(blocoUtilizador.userId, userId), eq(blocoUtilizador.blocoId, blocoId)));

  return (l?.perfil as Perfil) ?? null;
}

/** Devolve o perfil ou lança erro. O perfil "admin" passa sempre. */
export async function exige(userId: number, blocoId: number, perfis: Perfil[] = []): Promise<Perfil> {
  const p = await perfilNoBloco(userId, blocoId);

  if (!p || (perfis.length > 0 && p !== 'admin' && !perfis.includes(p))) {
    throw new ErroNegocio('Sem permissão para esta operação.');
  }

  return p;
}

/** Bloco pedido (?bloco=ID) entre os acessíveis, ou o primeiro. */
export function escolherBloco(blocosAcessiveis: BlocoAcesso[], pedido?: string): BlocoAcesso | null {
  if (blocosAcessiveis.length === 0) {
    return null;
  }

  return blocosAcessiveis.find((b) => String(b.id) === pedido) ?? blocosAcessiveis[0];
}

export const podeMarcar = (p: Perfil) => ['cirurgiao', 'coordenacao', 'admin'].includes(p);
export const podeDecidir = (p: Perfil) => ['secretariado', 'coordenacao', 'admin'].includes(p);
export const podeGerir = (p: Perfil) => ['coordenacao', 'admin'].includes(p);
