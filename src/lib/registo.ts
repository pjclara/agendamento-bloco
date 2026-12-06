import { and, desc, eq, gt, sql } from 'drizzle-orm';
import { db } from '@/db';
import { agendamentos, doentes, propostas, registoAlteracoes, sessoes, users } from '@/db/schema';
import { hhmm } from './util';

type Alteracao = { blocoId: number; data: string; userId: number | null; acao: string; descricao: string };

/** Regista uma alteração à escala. Nunca falha a operação principal. */
export async function registarAlteracao(d: Alteracao) {
  try {
    await db.insert(registoAlteracoes).values({ blocoId: d.blocoId, mes: d.data.slice(0, 7), data: d.data, userId: d.userId, acao: d.acao, descricao: d.descricao });
  } catch (e) {
    console.error('Falha ao registar alteração', e);
  }
}

/** Regista uma alteração a uma marcação, descrevendo o doente e a sessão. */
export async function registarMarcacao(userId: number | null, agendamentoId: number, acao: string, texto: string) {
  try {
    const [a] = await db
      .select({ blocoId: sessoes.blocoId, data: sessoes.data, inicio: sessoes.inicio, fim: sessoes.fim, doente: doentes.nome, processo: doentes.numeroProcesso })
      .from(agendamentos)
      .innerJoin(sessoes, eq(sessoes.id, agendamentos.sessaoId))
      .innerJoin(propostas, eq(propostas.id, agendamentos.propostaId))
      .innerJoin(doentes, eq(doentes.id, propostas.doenteId))
      .where(eq(agendamentos.id, agendamentoId));

    if (a) {
      await registarAlteracao({ blocoId: a.blocoId, data: a.data, userId, acao, descricao: `${texto}: ${a.doente} (proc. ${a.processo}) · ${a.data} ${hhmm(a.inicio)}–${hhmm(a.fim)}` });
    }
  } catch (e) {
    console.error('Falha ao registar alteração', e);
  }
}

export type LinhaRegisto = { id: number; data: string | null; acao: string; descricao: string; utilizador: string | null; criadoEm: string };

/** Alterações de um mês, das mais recentes para as mais antigas; `desde` limita às posteriores a uma data. */
export async function listarRegisto(blocoId: number, mes: string, limite = 100, desde?: Date): Promise<{ linhas: LinhaRegisto[]; total: number }> {
  const onde = and(eq(registoAlteracoes.blocoId, blocoId), eq(registoAlteracoes.mes, mes), desde ? gt(registoAlteracoes.criadoEm, desde) : undefined);

  const [linhas, [{ total }]] = await Promise.all([
    db
      .select({ id: registoAlteracoes.id, data: registoAlteracoes.data, acao: registoAlteracoes.acao, descricao: registoAlteracoes.descricao, utilizador: users.nome, criadoEm: registoAlteracoes.criadoEm })
      .from(registoAlteracoes)
      .leftJoin(users, eq(users.id, registoAlteracoes.userId))
      .where(onde)
      .orderBy(desc(registoAlteracoes.criadoEm), desc(registoAlteracoes.id))
      .limit(limite),
    db.select({ total: sql<number>`count(*)::int` }).from(registoAlteracoes).where(onde),
  ]);

  return { linhas: linhas.map((l) => ({ ...l, criadoEm: l.criadoEm.toISOString() })), total };
}
