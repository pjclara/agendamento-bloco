import { asc, count, eq } from 'drizzle-orm';
import { db } from '@/db';
import { blocos, blocoUtilizador, modelosSessao, propostas, sessoes } from '@/db/schema';
import { ErroNegocio } from './util';

const contar = async (tabela: typeof propostas | typeof sessoes | typeof blocoUtilizador | typeof modelosSessao, id: number) => {
  const [r] = await db.select({ n: count() }).from(tabela).where(eq(tabela.blocoId, id));

  return r.n;
};

/** Blocos com o que cada um tem associado (para decidir se se pode apagar). */
export async function listarBlocosCompleto() {
  const todos = await db.select().from(blocos).orderBy(asc(blocos.nome));

  return Promise.all(
    todos.map(async (b) => ({
      ...b,
      propostas: await contar(propostas, b.id),
      sessoes: await contar(sessoes, b.id),
      utilizadores: await contar(blocoUtilizador, b.id),
      horarios: await contar(modelosSessao, b.id),
    })),
  );
}

function validar(nome: string, instituicao: string) {
  if (!nome || !instituicao) {
    throw new ErroNegocio('Indique o nome do bloco e a instituição.');
  }
}

export async function criarBloco(d: { nome: string; instituicao: string }) {
  validar(d.nome, d.instituicao);
  await db.insert(blocos).values(d);
}

export async function editarBloco(d: { id: number; nome: string; instituicao: string }) {
  validar(d.nome, d.instituicao);
  await db.update(blocos).set({ nome: d.nome, instituicao: d.instituicao }).where(eq(blocos.id, d.id));
}

/** Só apaga blocos sem propostas nem sessões (acessos e horários saem com o bloco). */
export async function apagarBloco(id: number) {
  const [p, s] = await Promise.all([contar(propostas, id), contar(sessoes, id)]);

  if (p > 0 || s > 0) {
    throw new ErroNegocio(`Não é possível apagar: o bloco tem ${p} proposta(s) e ${s} sessão(ões). Apague-as primeiro ou deixe o bloco como está.`);
  }

  await db.delete(blocos).where(eq(blocos.id, id));
}
