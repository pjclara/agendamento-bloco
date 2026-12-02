import { and, asc, eq, ilike } from 'drizzle-orm';
import { db } from '@/db';
import { opcoesClinicas, propostas } from '@/db/schema';
import { ErroNegocio } from './util';

export type Tipo = 'patologia' | 'intervencao' | 'origem';

const coluna = (t: Tipo) => (t === 'patologia' ? propostas.patologia : t === 'origem' ? propostas.origem : propostas.intervencao);
const campo = (t: Tipo) => t;

const nomeValido = (n: string) => n.replaceAll(';', ',').trim();

export function validarTipo(t: string): Tipo {
  if (t !== 'patologia' && t !== 'intervencao' && t !== 'origem') {
    throw new ErroNegocio('Tipo inválido.');
  }

  return t;
}

export const listarOpcoes = () => db.select().from(opcoesClinicas).orderBy(asc(opcoesClinicas.tipo), asc(opcoesClinicas.nome));

export async function criarOpcao(tipo: Tipo, nome: string) {
  const n = nomeValido(nome);

  if (!n) {
    throw new ErroNegocio('Indique o nome.');
  }

  await db.insert(opcoesClinicas).values({ tipo, nome: n }).onConflictDoNothing();
}

/** Renomeia no catálogo e nas propostas que a usam (os valores guardam-se por texto, separados por "; "). */
export async function renomearOpcao(id: number, nome: string) {
  const n = nomeValido(nome);

  if (!n) {
    throw new ErroNegocio('Indique o nome.');
  }

  await db.transaction(async (tx) => {
    const [o] = await tx.select().from(opcoesClinicas).where(eq(opcoesClinicas.id, id));

    if (!o) {
      throw new ErroNegocio('Opção não encontrada.');
    }

    const [existe] = await tx
      .select({ id: opcoesClinicas.id })
      .from(opcoesClinicas)
      .where(and(eq(opcoesClinicas.tipo, o.tipo), eq(opcoesClinicas.nome, n)));

    if (existe && existe.id !== id) {
      throw new ErroNegocio('Já existe uma opção com esse nome.');
    }

    const tipo = validarTipo(o.tipo);
    const col = coluna(tipo);
    const usadas = await tx.select({ id: propostas.id, valor: col }).from(propostas).where(ilike(col, `%${o.nome.replace(/[%_\\]/g, '\\$&')}%`));

    for (const p of usadas) {
      // Patologia e intervenção guardam vários valores separados por "; "; a origem é um só.
      const partes = tipo === 'origem' ? [p.valor] : p.valor.split('; ');

      if (partes.includes(o.nome)) {
        const novo = [...new Set(partes.map((x) => (x === o.nome ? n : x)))].join('; ');
        await tx.update(propostas).set({ [campo(tipo)]: novo }).where(eq(propostas.id, p.id));
      }
    }

    await tx.update(opcoesClinicas).set({ nome: n }).where(eq(opcoesClinicas.id, id));
  });
}

/** Tira do catálogo (deixa de ser sugerida). As propostas existentes mantêm o texto. */
export async function apagarOpcao(id: number) {
  await db.delete(opcoesClinicas).where(eq(opcoesClinicas.id, id));
}
