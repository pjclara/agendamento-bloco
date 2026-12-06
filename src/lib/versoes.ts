import { and, between, desc, eq, gt, inArray, ne, sql } from 'drizzle-orm';
import { db, type Tx } from '@/db';
import { agendamentos, modelosSessao, propostaEventos, propostas, registoAlteracoes, sessoes, users, versoesEscala } from '@/db/schema';
import { exige } from './acesso';
import { registarAlteracao } from './registo';
import { ErroNegocio, somarDias } from './util';

type SessaoSnap = typeof sessoes.$inferSelect;
type AgendamentoSnap = Omit<typeof agendamentos.$inferSelect, 'criadoEm' | 'realizadaEm'> & { criadoEm: string; realizadaEm: string | null };
type Snapshot = { sessoes: SessaoSnap[]; agendamentos: AgendamentoSnap[] };

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

function validarMes(mes: string) {
  if (!MES.test(mes)) {
    throw new ErroNegocio('Mês inválido.');
  }
}

/** Primeiro e último dia do mês (AAAA-MM). */
function limites(mes: string): [string, string] {
  const [a, m] = mes.split('-').map(Number);
  const seguinte = new Date(Date.UTC(a, m, 1)).toISOString().slice(0, 10);

  return [`${mes}-01`, somarDias(seguinte, -1)];
}

async function tirarSnapshot(x: Tx | typeof db, blocoId: number, mes: string): Promise<Snapshot> {
  const [ini, fim] = limites(mes);
  const ss = await x.select().from(sessoes).where(and(eq(sessoes.blocoId, blocoId), between(sessoes.data, ini, fim)));
  const ids = ss.map((s) => s.id);
  const ags = ids.length ? await x.select().from(agendamentos).where(inArray(agendamentos.sessaoId, ids)) : [];

  return {
    sessoes: ss,
    agendamentos: ags.map((a) => ({ ...a, criadoEm: a.criadoEm.toISOString(), realizadaEm: a.realizadaEm ? a.realizadaEm.toISOString() : null })),
  };
}

async function guardar(userId: number, blocoId: number, mes: string, nome: string, automatica: boolean) {
  const snap = await tirarSnapshot(db, blocoId, mes);
  const [v] = await db
    .insert(versoesEscala)
    .values({
      blocoId,
      mes,
      nome,
      automatica,
      userId,
      nSessoes: snap.sessoes.length,
      nDoentes: snap.agendamentos.filter((a) => a.estado !== 'cancelado').length,
      dados: snap,
    })
    .returning({ id: versoesEscala.id });

  return v.id;
}

/** Guarda uma versão da escala de um mês (sessões e marcações), com um nome. Só a coordenação. */
export async function guardarVersao(userId: number, blocoId: number, mes: string, nome: string) {
  validarMes(mes);
  await exige(userId, blocoId, ['coordenacao']);

  if (!nome.trim()) {
    throw new ErroNegocio('Dê um nome à versão (por exemplo, “Escala aprovada”).');
  }

  await guardar(userId, blocoId, mes, nome.trim(), false);
  await registarAlteracao({ blocoId, data: `${mes}-01`, userId, acao: 'versao_guardada', descricao: `Versão guardada: ${nome.trim()}` });
}

export type VersaoLinha = {
  id: number;
  nome: string;
  automatica: boolean;
  criadaEm: string;
  utilizador: string | null;
  nSessoes: number;
  nDoentes: number;
  /** alterações registadas depois desta versão */
  alteracoesDesde: number;
};

export async function listarVersoes(blocoId: number, mes: string): Promise<VersaoLinha[]> {
  const linhas = await db
    .select({ id: versoesEscala.id, nome: versoesEscala.nome, automatica: versoesEscala.automatica, criadaEm: versoesEscala.criadaEm, utilizador: users.nome, nSessoes: versoesEscala.nSessoes, nDoentes: versoesEscala.nDoentes })
    .from(versoesEscala)
    .leftJoin(users, eq(users.id, versoesEscala.userId))
    .where(and(eq(versoesEscala.blocoId, blocoId), eq(versoesEscala.mes, mes)))
    .orderBy(desc(versoesEscala.criadaEm));

  return Promise.all(
    linhas.map(async (l) => {
      const [{ n }] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(registoAlteracoes)
        .where(and(eq(registoAlteracoes.blocoId, blocoId), eq(registoAlteracoes.mes, mes), gt(registoAlteracoes.criadoEm, l.criadaEm)));

      return { ...l, criadaEm: l.criadaEm.toISOString(), alteracoesDesde: n };
    }),
  );
}

export async function dataDaVersao(versaoId: number): Promise<Date | undefined> {
  const [v] = await db.select({ criadaEm: versoesEscala.criadaEm }).from(versoesEscala).where(eq(versoesEscala.id, versaoId));

  return v?.criadaEm;
}

export async function apagarVersao(userId: number, versaoId: number) {
  const [v] = await db.select({ blocoId: versoesEscala.blocoId }).from(versoesEscala).where(eq(versoesEscala.id, versaoId));

  if (!v) {
    throw new ErroNegocio('Versão não encontrada.');
  }

  await exige(userId, v.blocoId, ['coordenacao']);
  await db.delete(versoesEscala).where(eq(versoesEscala.id, versaoId));
}

/**
 * Repõe a escala de um mês tal como estava numa versão guardada: sessões e marcações.
 * Antes de restaurar guarda automaticamente uma versão do estado atual, para se poder voltar atrás.
 */
export async function restaurarVersao(userId: number, versaoId: number) {
  const [v] = await db.select().from(versoesEscala).where(eq(versoesEscala.id, versaoId));

  if (!v) {
    throw new ErroNegocio('Versão não encontrada.');
  }

  await exige(userId, v.blocoId, ['coordenacao']);
  await guardar(userId, v.blocoId, v.mes, `Antes de restaurar «${v.nome}»`, true);

  const snap = v.dados as Snapshot;
  const [ini, fim] = limites(v.mes);

  try {
    await db.transaction(async (tx) => {
      const utilizadores = new Set((await tx.select({ id: users.id }).from(users)).map((u) => u.id));
      const modelos = new Set((await tx.select({ id: modelosSessao.id }).from(modelosSessao)).map((m) => m.id));
      const utilizadorOuNulo = (id: number | null) => (id && utilizadores.has(id) ? id : null);

      const atuaisS = await tx.select({ id: sessoes.id }).from(sessoes).where(and(eq(sessoes.blocoId, v.blocoId), between(sessoes.data, ini, fim)));
      const idsAtuais = atuaisS.map((s) => s.id);
      const idsSnapS = new Set(snap.sessoes.map((s) => s.id));
      const atuaisA = idsAtuais.length ? await tx.select().from(agendamentos).where(inArray(agendamentos.sessaoId, idsAtuais)) : [];
      const idsSnapA = new Set(snap.agendamentos.map((a) => a.id));
      const propostasAfetadas = new Set([...atuaisA.map((a) => a.propostaId), ...snap.agendamentos.map((a) => a.propostaId)]);

      // O que não existia na versão sai: primeiro as marcações, depois as sessões.
      const apagarA = atuaisA.filter((a) => !idsSnapA.has(a.id)).map((a) => a.id);

      if (apagarA.length) {
        await tx.delete(agendamentos).where(inArray(agendamentos.id, apagarA));
      }

      const apagarS = idsAtuais.filter((id) => !idsSnapS.has(id));

      if (apagarS.length) {
        await tx.delete(sessoes).where(inArray(sessoes.id, apagarS));
      }

      // O que existia volta ao estado da versão.
      for (const s of snap.sessoes) {
        if (!utilizadores.has(s.cirurgiaoId)) {
          throw new ErroNegocio('O cirurgião de uma sessão desta versão já não existe.');
        }

        const { id, ...resto } = {
          ...s,
          modeloSessaoId: s.modeloSessaoId && modelos.has(s.modeloSessaoId) ? s.modeloSessaoId : null,
          ajudanteId: utilizadorOuNulo(s.ajudanteId),
          anestesistaId: utilizadorOuNulo(s.anestesistaId),
        };

        await tx.insert(sessoes).values({ id, ...resto }).onConflictDoUpdate({ target: sessoes.id, set: resto });
      }

      // As que deixam de estar ativas primeiro, para nunca haver duas marcações ativas do mesmo doente.
      const ordenadas = [...snap.agendamentos].sort((a, b) => Number(a.estado !== 'cancelado') - Number(b.estado !== 'cancelado'));

      for (const a of ordenadas) {
        const { id, ...resto } = {
          ...a,
          criadoEm: new Date(a.criadoEm),
          realizadaEm: a.realizadaEm ? new Date(a.realizadaEm) : null,
          cirurgiaoId: utilizadorOuNulo(a.cirurgiaoId),
          ajudanteId: utilizadorOuNulo(a.ajudanteId),
          marcadoPor: utilizadores.has(a.marcadoPor) ? a.marcadoPor : userId,
          decididoPor: utilizadorOuNulo(a.decididoPor),
          realizadaPor: utilizadorOuNulo(a.realizadaPor),
          cirurgiaoRealId: utilizadorOuNulo(a.cirurgiaoRealId),
          ajudanteRealId: utilizadorOuNulo(a.ajudanteRealId),
          anestesistaRealId: utilizadorOuNulo(a.anestesistaRealId),
        };

        await tx.insert(agendamentos).values({ id, ...resto }).onConflictDoUpdate({ target: agendamentos.id, set: resto });
      }

      // O estado de cada proposta acompanha as suas marcações.
      for (const pid of propostasAfetadas) {
        const [p] = await tx.select({ estado: propostas.estado }).from(propostas).where(eq(propostas.id, pid));

        if (!p) {
          continue;
        }

        const ativas = await tx.select({ estado: agendamentos.estado }).from(agendamentos).where(and(eq(agendamentos.propostaId, pid), ne(agendamentos.estado, 'cancelado')));
        const desejado = ativas.some((a) => a.estado === 'operado') ? 'realizada' : ativas.length > 0 ? 'agendada' : ['agendada', 'realizada'].includes(p.estado) ? 'em_lista' : p.estado;

        if (desejado !== p.estado) {
          await tx.update(propostas).set({ estado: desejado }).where(eq(propostas.id, pid));
          await (tx as Tx).insert(propostaEventos).values({ propostaId: pid, estadoDe: p.estado, estadoPara: desejado, userId, nota: `Escala restaurada para a versão «${v.nome}»` });
        }
      }
    });
  } catch (e) {
    if (e instanceof ErroNegocio) {
      throw e;
    }

    if ((e as { code?: string }).code === '23505' || (e as { cause?: { code?: string } }).cause?.code === '23505') {
      throw new ErroNegocio('Não foi possível restaurar: um doente desta versão está agora marcado noutra data ou noutro mês. Resolva essa marcação e tente de novo.');
    }

    throw e;
  }

  await registarAlteracao({ blocoId: v.blocoId, data: `${v.mes}-01`, userId, acao: 'versao_restaurada', descricao: `Escala restaurada para a versão «${v.nome}»` });
}
