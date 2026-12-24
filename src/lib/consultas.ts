import { and, asc, between, desc, eq, inArray, isNull, ne } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/db';
import {
  agendamentos,
  avisos,
  blocoUtilizador,
  doentes,
  modelosSessao,
  opcoesClinicas,
  prioridades,
  propostas,
  sessoes,
  users,
} from '@/db/schema';
import type { Perfil } from './acesso';
import { equipaIds, procurarSessoes, descreve } from './conflitos';
import { diasEntre, hhmm, hoje, minutosEntre, somarDias } from './util';

async function profissionaisDoBloco(blocoId: number, perfis: string[]) {
  return db
    .select({ id: users.id, nome: users.nome })
    .from(users)
    .innerJoin(blocoUtilizador, eq(blocoUtilizador.userId, users.id))
    .where(and(eq(blocoUtilizador.blocoId, blocoId), inArray(blocoUtilizador.perfil, perfis)))
    .orderBy(asc(users.nome));
}

/** Quem pode ser cirurgião ou ajudante: cirurgiões e também a coordenação/admin, que costumam operar. */
export async function equipaDoBloco(blocoId: number) {
  return profissionaisDoBloco(blocoId, ['cirurgiao', 'coordenacao', 'admin']);
}

/** Anestesistas do bloco: só aparecem nos selects de anestesia. */
export async function anestesistasDoBloco(blocoId: number) {
  return profissionaisDoBloco(blocoId, ['anestesista']);
}

export async function listarPrioridades() {
  return db.select({ id: prioridades.id, nome: prioridades.nome }).from(prioridades).orderBy(asc(prioridades.ordem));
}

/** Lista de espera de um bloco: por prioridade e depois por data de inscrição. */
export async function listaEspera(blocoId: number) {
  const ajup = alias(users, 'ajup');
  const linhas = await db
    .select({
      id: propostas.id,
      doente: doentes.nome,
      processo: doentes.numeroProcesso,
      origem: propostas.origem,
      patologia: propostas.patologia,
      intervencao: propostas.intervencao,
      prioridade: prioridades.nome,
      prioridadeId: propostas.prioridadeId,
      cirurgiao: users.nome,
      cirurgiaoId: propostas.cirurgiaoId,
      ajudante: ajup.nome,
      ajudanteId: propostas.ajudanteId,
      duracaoEstimadaMin: propostas.duracaoEstimadaMin,
      notas: propostas.notas,
      dataLimite: propostas.dataLimite,
      dataInscricao: propostas.dataInscricao,
    })
    .from(propostas)
    .innerJoin(doentes, eq(doentes.id, propostas.doenteId))
    .innerJoin(prioridades, eq(prioridades.id, propostas.prioridadeId))
    .innerJoin(users, eq(users.id, propostas.cirurgiaoId))
    .leftJoin(ajup, eq(ajup.id, propostas.ajudanteId))
    .where(and(eq(propostas.blocoId, blocoId), eq(propostas.estado, 'em_lista')))
    .orderBy(asc(prioridades.ordem), asc(propostas.dataInscricao), asc(propostas.id));

  const h = hoje();

  return linhas.map((l) => ({
    ...l,
    diasEmLista: diasEntre(l.dataInscricao, h),
    // dias até ao limite do SIGIC (negativo = ultrapassado)
    diasParaLimite: l.dataLimite ? diasEntre(h, l.dataLimite) : null,
  }));
}

export type SessaoMapa = Awaited<ReturnType<typeof dadosMapa>>['sessoes'][number];

/** Sessões do bloco entre duas datas (inclusive); com `soMarcadas`, só as que têm doentes marcados. */
export async function dadosMapa(blocoId: number, de: string, ate: string, perfil: Perfil, userId: number, soMarcadas = false) {
  const cir = alias(users, 'cir');
  const aju = alias(users, 'aju');
  const ane = alias(users, 'ane');
  const acir = alias(users, 'acir');
  const aaju = alias(users, 'aaju');
  const rcir = alias(users, 'rcir');
  const raju = alias(users, 'raju');
  const rane = alias(users, 'rane');

  const linhas = await db
    .select({
      s: sessoes,
      cirurgiao: cir.nome,
      ajudante: aju.nome,
      anestesista: ane.nome,
    })
    .from(sessoes)
    .innerJoin(cir, eq(cir.id, sessoes.cirurgiaoId))
    .leftJoin(aju, eq(aju.id, sessoes.ajudanteId))
    .leftJoin(ane, eq(ane.id, sessoes.anestesistaId))
    .where(and(eq(sessoes.blocoId, blocoId), between(sessoes.data, de, ate)))
    .orderBy(asc(sessoes.data), asc(sessoes.inicio));

  const ids = linhas.map((l) => l.s.id);

  const marcacoes = ids.length
    ? await db
        .select({
          id: agendamentos.id,
          sessaoId: agendamentos.sessaoId,
          ordem: agendamentos.ordem,
          estado: agendamentos.estado,
          duracaoMin: agendamentos.duracaoMin,
          motivo: agendamentos.motivoCancelamento,
          confirmadoEm: agendamentos.confirmadoEm,
          confirmadoVia: agendamentos.confirmadoVia,
          marcadoPor: agendamentos.marcadoPor,
          cirurgiaoProposta: propostas.cirurgiaoId,
          agCirurgiaoId: agendamentos.cirurgiaoId,
          agAjudanteId: agendamentos.ajudanteId,
          agCirurgiao: acir.nome,
          agAjudante: aaju.nome,
          intervencaoRealizada: agendamentos.intervencaoRealizada,
          cirurgiaoReal: rcir.nome,
          ajudanteReal: raju.nome,
          anestesistaReal: rane.nome,
          doente: doentes.nome,
          processo: doentes.numeroProcesso,
          propostaId: propostas.id,
          intervencao: propostas.intervencao,
          origem: propostas.origem,
          patologia: propostas.patologia,
              prioridadeId: propostas.prioridadeId,
          duracaoEstimadaMin: propostas.duracaoEstimadaMin,
          notas: propostas.notas,
          dataLimite: propostas.dataLimite,
          propAjudanteId: propostas.ajudanteId,
        })
        .from(agendamentos)
        .innerJoin(propostas, eq(propostas.id, agendamentos.propostaId))
        .innerJoin(doentes, eq(doentes.id, propostas.doenteId))
        .leftJoin(acir, eq(acir.id, agendamentos.cirurgiaoId))
        .leftJoin(aaju, eq(aaju.id, agendamentos.ajudanteId))
        .leftJoin(rcir, eq(rcir.id, agendamentos.cirurgiaoRealId))
        .leftJoin(raju, eq(raju.id, agendamentos.ajudanteRealId))
        .leftJoin(rane, eq(rane.id, agendamentos.anestesistaRealId))
        .where(inArray(agendamentos.sessaoId, ids))
        .orderBy(asc(agendamentos.ordem))
    : [];

  const gere = perfil === 'coordenacao' || perfil === 'admin';

  const sessoesMapa = await Promise.all(
    linhas
      .filter(({ s }) => !soMarcadas || marcacoes.some((m) => m.sessaoId === s.id && m.estado !== 'cancelado'))
      .map(async ({ s, cirurgiao, ajudante, anestesista }) => {
      const todas = marcacoes.filter((m) => m.sessaoId === s.id);
      const dela = todas.filter((m) => m.estado !== 'cancelado');
      const canceladas = todas.filter((m) => m.estado === 'cancelado');
      const linha = (m: (typeof marcacoes)[number]) => ({
        id: m.id,
        ordem: m.ordem,
        estado: m.estado,
        confirmadoEm: m.confirmadoEm,
        confirmadoVia: m.confirmadoVia,
        duracaoMin: m.duracaoMin,
        doente: m.doente,
        processo: m.processo,
        intervencao: m.intervencao,
        proposta: {
          id: m.propostaId,
          doente: m.doente,
          processo: m.processo,
          origem: m.origem,
          patologia: m.patologia,
          intervencao: m.intervencao,
          prioridadeId: m.prioridadeId,
          duracaoEstimadaMin: m.duracaoEstimadaMin,
          notas: m.notas,
          dataLimite: m.dataLimite,
          cirurgiaoId: m.cirurgiaoProposta,
          ajudanteId: m.propAjudanteId,
        },
        // equipa deste doente: a própria ou, se não tiver, a da sessão
        motivo: m.motivo,
        // ids para pré-preencher o registo da cirurgia
        ajudanteEfetivoId: m.agAjudanteId ?? s.ajudanteId,
        realizada: m.estado === 'operado' ? { intervencao: m.intervencaoRealizada ?? m.intervencao, cirurgiao: m.cirurgiaoReal, ajudante: m.ajudanteReal, anestesista: m.anestesistaReal } : null,
        cirurgiaoId: m.agCirurgiaoId,
        ajudanteId: m.agAjudanteId,
        // cirurgião efetivo (do doente ou, se não tiver, o da sessão): dá a cor da linha
        corId: m.agCirurgiaoId ?? s.cirurgiaoId,
        cirurgiao: m.agCirurgiao ?? cirurgiao,
        ajudante: m.agAjudante ?? ajudante,
        editavel: gere || (perfil === 'cirurgiao' && m.cirurgiaoProposta === userId),
        alteravel: gere || (perfil === 'cirurgiao' && (m.marcadoPor === userId || m.cirurgiaoProposta === userId || m.agCirurgiaoId === userId)),
      });

      const conflitos =
        s.estado === 'aberta'
          ? await procurarSessoes({ data: s.data, inicio: s.inicio, fim: s.fim, ids: equipaIds(s), ignorar: s.id })
          : [];

      return {
        id: s.id,
        data: s.data,
        inicio: hhmm(s.inicio),
        fim: hhmm(s.fim),
        estado: s.estado,
        origem: s.origem,
        modeloSessaoId: s.modeloSessaoId,
        cirurgiaoId: s.cirurgiaoId,
        ajudanteId: s.ajudanteId,
        anestesistaId: s.anestesistaId,
        cirurgiao,
        ajudante,
        anestesista,
        duracaoSessaoMin: minutosEntre(s.inicio, s.fim),
        duracaoUsadaMin: dela.reduce((t, m) => t + m.duracaoMin, 0),
        conflitos: conflitos.map((c) => descreve([c])),
        agendamentos: dela.map(linha),
        canceladas: canceladas.map(linha),
      };
    }),
  );

  const emLista = await listaEspera(blocoId);

  return {
    sessoes: sessoesMapa,
    emLista: emLista.map((p) => ({
      id: p.id,
      doente: p.doente,
      processo: p.processo,
      intervencao: p.intervencao,
      duracaoEstimadaMin: p.duracaoEstimadaMin,
      cirurgiaoId: p.cirurgiaoId,
      ajudanteId: p.ajudanteId,
    })),
  };
}

export async function horarios(blocoId: number) {
  const cir = alias(users, 'cir');
  const aju = alias(users, 'aju');
  const ane = alias(users, 'ane');

  const linhas = await db
    .select({ m: modelosSessao, cirurgiao: cir.nome, ajudante: aju.nome, anestesista: ane.nome })
    .from(modelosSessao)
    .innerJoin(cir, eq(cir.id, modelosSessao.cirurgiaoId))
    .leftJoin(aju, eq(aju.id, modelosSessao.ajudanteId))
    .leftJoin(ane, eq(ane.id, modelosSessao.anestesistaId))
    .where(eq(modelosSessao.blocoId, blocoId))
    .orderBy(asc(modelosSessao.diaSemana), asc(modelosSessao.inicio));

  return linhas.map(({ m, cirurgiao, ajudante, anestesista }) => ({
    id: m.id,
    diaSemana: m.diaSemana,
    inicio: hhmm(m.inicio),
    fim: hhmm(m.fim),
    ativo: m.ativo,
    cirurgiao,
    ajudante,
    anestesista,
  }));
}

export async function avisosNaoLidos(userId: number) {
  const linhas = await db
    .select()
    .from(avisos)
    .where(and(eq(avisos.userId, userId), isNull(avisos.lidoEm)))
    .orderBy(desc(avisos.criadoEm))
    .limit(10);

  return linhas.map((a) => ({
    id: a.id,
    ...(a.dados as {
      doente: string;
      processo: string;
      intervencao: string;
      dataSessao: string;
      motivo: string;
    }),
  }));
}

export type SessaoMes = Awaited<ReturnType<typeof dadosMes>>[number];

/** Sessões do bloco entre duas datas (AAAA-MM-DD), só com o resumo para o mapa mensal. */
export async function dadosMes(blocoId: number, de: string, ate: string, perfil: Perfil, userId: number) {
  const cir = alias(users, 'cir');

  const linhas = await db
    .select({ s: sessoes, cirurgiao: cir.nome })
    .from(sessoes)
    .innerJoin(cir, eq(cir.id, sessoes.cirurgiaoId))
    .where(and(eq(sessoes.blocoId, blocoId), between(sessoes.data, de, ate)))
    .orderBy(asc(sessoes.data), asc(sessoes.inicio));

  const ids = linhas.map((l) => l.s.id);

  const marcacoes = ids.length
    ? await db
        .select({
          id: agendamentos.id,
          sessaoId: agendamentos.sessaoId,
          duracaoMin: agendamentos.duracaoMin,
          estado: agendamentos.estado,
          doente: doentes.nome,
          processo: doentes.numeroProcesso,
          intervencao: propostas.intervencao,
          notas: propostas.notas,
          propostaId: propostas.id,
          origem: propostas.origem,
          patologia: propostas.patologia,
          prioridadeId: propostas.prioridadeId,
          duracaoEstimadaMin: propostas.duracaoEstimadaMin,
          dataLimite: propostas.dataLimite,
          cirurgiaoProposta: propostas.cirurgiaoId,
          propAjudanteId: propostas.ajudanteId,
        })
        .from(agendamentos)
        .innerJoin(propostas, eq(propostas.id, agendamentos.propostaId))
        .innerJoin(doentes, eq(doentes.id, propostas.doenteId))
        .where(and(inArray(agendamentos.sessaoId, ids), ne(agendamentos.estado, 'cancelado')))
        .orderBy(asc(agendamentos.ordem))
    : [];

  const gere = perfil === 'coordenacao' || perfil === 'admin';

  return linhas.map(({ s, cirurgiao }) => {
    const dela = marcacoes.filter((m) => m.sessaoId === s.id);

    return {
      id: s.id,
      data: s.data,
      inicio: hhmm(s.inicio),
      fim: hhmm(s.fim),
      estado: s.estado,
      cirurgiao,
      doentes: dela.length,
      duracaoSessaoMin: minutosEntre(s.inicio, s.fim),
      duracaoUsadaMin: dela.reduce((t, m) => t + m.duracaoMin, 0),
      lista: dela.map((m) => ({
        id: m.id,
        doente: m.doente,
        processo: m.processo,
        intervencao: m.intervencao,
        estado: m.estado,
        duracaoMin: m.duracaoMin,
        notas: m.notas,
        // só vai preenchida se o utilizador puder editar este doente
        proposta:
          m.estado !== 'operado' && (gere || (perfil === 'cirurgiao' && m.cirurgiaoProposta === userId))
            ? {
                id: m.propostaId,
                doente: m.doente,
                processo: m.processo,
                origem: m.origem,
                patologia: m.patologia,
                intervencao: m.intervencao,
                prioridadeId: m.prioridadeId,
                duracaoEstimadaMin: m.duracaoEstimadaMin,
                notas: m.notas,
                dataLimite: m.dataLimite,
                cirurgiaoId: m.cirurgiaoProposta,
                ajudanteId: m.propAjudanteId,
              }
            : null,
      })),
    };
  });
}

/** Opções já registadas de patologia e intervenção, para sugerir no formulário. */
export async function opcoesDoCatalogo() {
  const linhas = await db.select().from(opcoesClinicas).orderBy(asc(opcoesClinicas.nome));

  return {
    patologias: linhas.filter((l) => l.tipo === 'patologia').map((l) => l.nome),
    intervencoes: linhas.filter((l) => l.tipo === 'intervencao').map((l) => l.nome),
    origens: linhas.filter((l) => l.tipo === 'origem').map((l) => l.nome),
  };
}

/** Doentes operados (cirurgias confirmadas) de um bloco, entre duas datas de sessão. */
export async function listaOperados(blocoId: number, de: string, ate: string) {
  const rcir = alias(users, 'rcir');
  const raju = alias(users, 'raju');
  const rane = alias(users, 'rane');

  const linhas = await db
    .select({
      id: agendamentos.id,
      data: sessoes.data,
      doente: doentes.nome,
      processo: doentes.numeroProcesso,
      intervencaoProposta: propostas.intervencao,
      patologia: propostas.patologia,
      origem: propostas.origem,
      intervencaoRealizada: agendamentos.intervencaoRealizada,
      cirurgiaoId: agendamentos.cirurgiaoRealId,
      cirurgiao: rcir.nome,
      ajudanteId: agendamentos.ajudanteRealId,
      anestesistaId: agendamentos.anestesistaRealId,
      ajudante: raju.nome,
      anestesista: rane.nome,
      registadaEm: agendamentos.realizadaEm,
    })
    .from(agendamentos)
    .innerJoin(sessoes, eq(sessoes.id, agendamentos.sessaoId))
    .innerJoin(propostas, eq(propostas.id, agendamentos.propostaId))
    .innerJoin(doentes, eq(doentes.id, propostas.doenteId))
    .leftJoin(rcir, eq(rcir.id, agendamentos.cirurgiaoRealId))
    .leftJoin(raju, eq(raju.id, agendamentos.ajudanteRealId))
    .leftJoin(rane, eq(rane.id, agendamentos.anestesistaRealId))
    .where(and(eq(sessoes.blocoId, blocoId), eq(agendamentos.estado, 'operado'), between(sessoes.data, de, ate)))
    .orderBy(desc(sessoes.data), desc(agendamentos.id));

  return linhas.map((l) => ({
    id: l.id,
    data: l.data,
    doente: l.doente,
    processo: l.processo,
    patologia: l.patologia,
    origem: l.origem,
    intervencao: l.intervencaoRealizada ?? l.intervencaoProposta,
    diferente: !!l.intervencaoRealizada && l.intervencaoRealizada !== l.intervencaoProposta,
    cirurgiaoId: l.cirurgiaoId,
    cirurgiao: l.cirurgiao,
    ajudanteId: l.ajudanteId,
    anestesistaId: l.anestesistaId,
    ajudante: l.ajudante,
    anestesista: l.anestesista,
  }));
}

/** Sessões abertas e futuras (próximos 90 dias) com tempo livre: para agendar logo ao registar a proposta. */
export async function sessoesAbertasDoBloco(blocoId: number) {
  const cir = alias(users, 'cir');
  const h = hoje();

  const linhas = await db
    .select({ s: sessoes, cirurgiao: cir.nome })
    .from(sessoes)
    .innerJoin(cir, eq(cir.id, sessoes.cirurgiaoId))
    .where(and(eq(sessoes.blocoId, blocoId), eq(sessoes.estado, 'aberta'), between(sessoes.data, h, somarDias(h, 90))))
    .orderBy(asc(sessoes.data), asc(sessoes.inicio));

  const ids = linhas.map((l) => l.s.id);
  const usados = ids.length
    ? await db
        .select({ sessaoId: agendamentos.sessaoId, duracaoMin: agendamentos.duracaoMin })
        .from(agendamentos)
        .where(and(inArray(agendamentos.sessaoId, ids), ne(agendamentos.estado, 'cancelado')))
    : [];

  return linhas
    .map(({ s, cirurgiao }) => ({
      id: s.id,
      data: s.data,
      inicio: hhmm(s.inicio),
      fim: hhmm(s.fim),
      cirurgiao,
      livreMin: minutosEntre(s.inicio, s.fim) - usados.filter((u) => u.sessaoId === s.id).reduce((t, u) => t + u.duracaoMin, 0),
    }))
    .filter((s) => s.livreMin > 0);
}

export type DiaPassado = { data: string; sessoes: number; doentes: number };

/** Dias já passados (últimos 120) com sessões, sem os detalhes: servem de separadores carregados sob pedido. */
export async function diasPassados(blocoId: number): Promise<DiaPassado[]> {
  const h = hoje();

  const linhas = await db
    .select({ id: sessoes.id, data: sessoes.data })
    .from(sessoes)
    .where(and(eq(sessoes.blocoId, blocoId), between(sessoes.data, somarDias(h, -120), somarDias(h, -1))))
    .orderBy(desc(sessoes.data));

  const ids = linhas.map((l) => l.id);
  const marcacoes = ids.length
    ? await db
        .select({ sessaoId: agendamentos.sessaoId })
        .from(agendamentos)
        .where(and(inArray(agendamentos.sessaoId, ids), ne(agendamentos.estado, 'cancelado')))
    : [];

  const dias = new Map<string, DiaPassado>();

  for (const l of linhas) {
    const d = dias.get(l.data) ?? { data: l.data, sessoes: 0, doentes: 0 };
    d.sessoes += 1;
    d.doentes += marcacoes.filter((m) => m.sessaoId === l.id).length;
    dias.set(l.data, d);
  }

  return [...dias.values()];
}
