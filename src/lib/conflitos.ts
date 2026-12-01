import { and, eq, gt, inArray, lt, ne, or } from 'drizzle-orm';
import { db } from '@/db';
import { blocos, modelosSessao, sessoes } from '@/db/schema';
import { hhmm } from './util';

type Equipa = { cirurgiaoId?: number | null; ajudanteId?: number | null; anestesistaId?: number | null };

/** IDs distintos da equipa. */
export function equipaIds(e: Equipa): number[] {
  return [...new Set([e.cirurgiaoId, e.ajudanteId, e.anestesistaId].filter((x): x is number => !!x))];
}

export type Conflito = { bloco: string; inicio: string; fim: string };

export const descreve = (c: Conflito[]): string => c.map((x) => `${x.bloco} ${hhmm(x.inicio)}–${hhmm(x.fim)}`).join('; ');

/**
 * Sessões abertas ou fechadas, no mesmo dia, que se sobrepõem
 * e partilham alguém da equipa (mesmo bloco ou outro).
 */
export async function procurarSessoes(p: {
  data: string;
  inicio: string;
  fim: string;
  ids: number[];
  ignorar?: number;
}): Promise<Conflito[]> {
  if (p.ids.length === 0) {
    return [];
  }

  return db
    .select({ bloco: blocos.nome, inicio: sessoes.inicio, fim: sessoes.fim })
    .from(sessoes)
    .innerJoin(blocos, eq(blocos.id, sessoes.blocoId))
    .where(
      and(
        eq(sessoes.data, p.data),
        inArray(sessoes.estado, ['aberta', 'fechada']),
        lt(sessoes.inicio, p.fim),
        gt(sessoes.fim, p.inicio),
        p.ignorar ? ne(sessoes.id, p.ignorar) : undefined,
        or(
          inArray(sessoes.cirurgiaoId, p.ids),
          inArray(sessoes.ajudanteId, p.ids),
          inArray(sessoes.anestesistaId, p.ids),
        ),
      ),
    );
}

/** Horários semanais ativos, no mesmo dia da semana, que se sobrepõem e partilham alguém da equipa. */
export async function procurarModelos(p: {
  diaSemana: number;
  inicio: string;
  fim: string;
  ids: number[];
  ignorar?: number;
}): Promise<Conflito[]> {
  if (p.ids.length === 0) {
    return [];
  }

  return db
    .select({ bloco: blocos.nome, inicio: modelosSessao.inicio, fim: modelosSessao.fim })
    .from(modelosSessao)
    .innerJoin(blocos, eq(blocos.id, modelosSessao.blocoId))
    .where(
      and(
        eq(modelosSessao.ativo, true),
        eq(modelosSessao.diaSemana, p.diaSemana),
        lt(modelosSessao.inicio, p.fim),
        gt(modelosSessao.fim, p.inicio),
        p.ignorar ? ne(modelosSessao.id, p.ignorar) : undefined,
        or(
          inArray(modelosSessao.cirurgiaoId, p.ids),
          inArray(modelosSessao.ajudanteId, p.ids),
          inArray(modelosSessao.anestesistaId, p.ids),
        ),
      ),
    );
}
