import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { blocos } from '@/db/schema';
import { ErroNegocio } from './util';

export const listarBlocosCompleto = () => db.select().from(blocos).orderBy(asc(blocos.nome));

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
