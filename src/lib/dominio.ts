import { and, eq, inArray, isNull, ne, sql } from 'drizzle-orm';
import { db, type Tx } from '@/db';
import {
  agendamentos,
  avisos,
  blocoUtilizador,
  doentes,
  modelosSessao,
  opcoesClinicas,
  propostaEventos,
  propostas,
  sessoes,
  sessoesIgnoradas,
} from '@/db/schema';
import { exige } from './acesso';
import { registarAlteracao, registarMarcacao } from './registo';
import { descreve, equipaIds, procurarModelos, procurarSessoes } from './conflitos';
import { ErroDoenteExistente, ErroNegocio, diaSemanaIso, hhmm, hoje, mesmoNome, minutosEntre, somarDias } from './util';

async function evento(tx: Tx, propostaId: number, de: string | null, para: string, userId: number, nota?: string) {
  await tx.insert(propostaEventos).values({ propostaId, estadoDe: de, estadoPara: para, userId, nota });
}

/* ---------- Propostas ---------- */

export type NovaProposta = {
  nome: string;
  numeroProcesso: string;
  blocoId: number;
  origem: string;
  patologias: string[];
  intervencoes: string[];
  prioridadeId: number;
  duracaoEstimadaMin: number | null;
  notas: string;
  /** data limite do SIGIC (AAAA-MM-DD); ignorada se a origem não for SIGIC */
  dataLimite: string | null;
  /** cirurgião e ajudante da proposta (a mesma equipa passa para o agendamento) */
  cirurgiaoId: number;
  ajudanteId: number | null;
  /** id do doente já existente que o utilizador confirmou ser o mesmo, apesar do nome diferente */
  doenteConfirmadoId?: number | null;
  /** se indicada, a proposta é logo agendada nesta sessão */
  sessaoId: number | null;
};

/** Valores únicos, aparados e sem ";" (separador de múltiplos valores). */
const limpar = (v: string[]) => [...new Set(v.map((x) => x.replaceAll(';', ',').trim()).filter(Boolean))];

const ehSigic = (origem: string) => origem.trim().toLowerCase() === 'sigic';

/** Data limite válida, e só para propostas do SIGIC. */
function limiteSigic(origem: string, data: string | null): string | null {
  if (!data || !ehSigic(origem)) {
    return null;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(data))) {
    throw new ErroNegocio('Data limite inválida.');
  }

  return data;
}

/** Registo na consulta: cria (ou reaproveita) o doente e inscreve em lista. */
export async function criarProposta(userId: number, d: NovaProposta): Promise<number> {
  const perfil = await exige(userId, d.blocoId, ['cirurgiao', 'coordenacao']);

  if (perfil === 'cirurgiao' && d.cirurgiaoId !== userId) {
    throw new ErroNegocio('Só a coordenação regista propostas de outro cirurgião.');
  }

  await validarEquipaDoente(d.blocoId, { cirurgiaoId: d.cirurgiaoId, ajudanteId: d.ajudanteId });

  const origem = d.origem.replaceAll(';', ',').trim();

  if (!origem) {
    throw new ErroNegocio('Indique a origem.');
  }

  const patologias = limpar(d.patologias);
  const intervencoes = limpar(d.intervencoes);

  if (patologias.length === 0 || intervencoes.length === 0) {
    throw new ErroNegocio('Indique pelo menos uma patologia e uma intervenção.');
  }

  let agendamentoNovo: number | null = null;

  const novaId = await db.transaction(async (tx) => {
    await tx
      .insert(opcoesClinicas)
      .values([
        { tipo: 'origem', nome: origem },
        ...patologias.map((nome) => ({ tipo: 'patologia', nome })),
        ...intervencoes.map((nome) => ({ tipo: 'intervencao', nome })),
      ])
      .onConflictDoNothing();

    await tx.insert(doentes).values({ nome: d.nome, numeroProcesso: d.numeroProcesso }).onConflictDoNothing();
    const [doente] = await tx.select().from(doentes).where(eq(doentes.numeroProcesso, d.numeroProcesso));

    if (!mesmoNome(doente.nome, d.nome) && d.doenteConfirmadoId !== doente.id) {
      throw new ErroDoenteExistente({ id: doente.id, nome: doente.nome, numeroProcesso: doente.numeroProcesso });
    }

    const [p] = await tx
      .insert(propostas)
      .values({
        doenteId: doente.id,
        cirurgiaoId: d.cirurgiaoId,
        ajudanteId: d.ajudanteId,
        blocoId: d.blocoId,
        dataConsulta: hoje(),
        dataInscricao: hoje(),
        origem,
        patologia: patologias.join('; '),
        intervencao: intervencoes.join('; '),
        prioridadeId: d.prioridadeId,
        duracaoEstimadaMin: d.duracaoEstimadaMin,
        notas: d.notas.trim() || null,
        dataLimite: limiteSigic(origem, d.dataLimite),
        estado: 'em_lista',
      })
      .returning({ id: propostas.id });

    await evento(tx, p.id, null, 'em_lista', userId, 'Proposta registada na consulta');

    // Já se sabe para quando: agenda logo, na mesma operação.
    if (d.sessaoId) {
      const sessao = await carregarSessao(d.sessaoId);

      if (sessao.blocoId !== d.blocoId || sessao.estado !== 'aberta' || sessao.data < hoje()) {
        throw new ErroNegocio('A sessão escolhida já não está disponível.');
      }

      const duracao = d.duracaoEstimadaMin ?? 60;

      if ((await minutosUsados(tx, sessao.id)) + duracao > minutosEntre(sessao.inicio, sessao.fim)) {
        throw new ErroNegocio(ERRO_TEMPO);
      }

      const [{ max }] = await tx
        .select({ max: sql<number>`coalesce(max(${agendamentos.ordem}), 0)::int` })
        .from(agendamentos)
        .where(and(eq(agendamentos.sessaoId, sessao.id), ne(agendamentos.estado, 'cancelado')));

      const [novo] = await tx
        .insert(agendamentos)
        .values({
          propostaId: p.id,
          sessaoId: sessao.id,
          ordem: max + 1,
          duracaoMin: duracao,
          cirurgiaoId: d.cirurgiaoId,
          ajudanteId: d.ajudanteId,
          marcadoPor: userId,
        })
        .returning({ id: agendamentos.id });
      agendamentoNovo = novo.id;

      await tx.update(propostas).set({ estado: 'agendada' }).where(eq(propostas.id, p.id));
      await evento(tx, p.id, 'em_lista', 'agendada', userId, 'Agendada ao registar a proposta');
    }

    return p.id;
  });

  if (agendamentoNovo) {
    await registarMarcacao(userId, agendamentoNovo, 'marcar', 'Doente marcado ao registar a proposta');
  }

  return novaId;
}

export type DadosDoente = { nome: string; numeroProcesso: string };

/**
 * Corrige o nome e o n.º de processo do doente. A ficha é única, por isso a correção
 * aparece em todas as propostas dele. Devolve a descrição da alteração, ou nulo se nada mudou.
 */
async function corrigirDoente(tx: Tx, doenteId: number, d: DadosDoente): Promise<string | null> {
  const nome = d.nome.trim();
  const numeroProcesso = d.numeroProcesso.trim();

  if (!nome || !numeroProcesso) {
    throw new ErroNegocio('Indique o nome e o n.º de processo do doente.');
  }

  const [atual] = await tx.select().from(doentes).where(eq(doentes.id, doenteId)).for('update');

  if (atual.nome === nome && atual.numeroProcesso === numeroProcesso) {
    return null;
  }

  const [outro] = await tx
    .select({ id: doentes.id })
    .from(doentes)
    .where(and(eq(doentes.numeroProcesso, numeroProcesso), ne(doentes.id, doenteId)));

  if (outro) {
    throw new ErroNegocio('Já existe outro doente com esse n.º de processo.');
  }

  await tx.update(doentes).set({ nome, numeroProcesso }).where(eq(doentes.id, doenteId));

  return `Dados do doente corrigidos: ${atual.nome} (proc. ${atual.numeroProcesso}) → ${nome} (proc. ${numeroProcesso})`;
}

/* ---------- Marcações ---------- */

async function carregarSessao(id: number) {
  const [s] = await db.select().from(sessoes).where(eq(sessoes.id, id));

  if (!s) {
    throw new ErroNegocio('Sessão não encontrada.');
  }

  return s;
}

async function carregarAgendamento(id: number) {
  const [a] = await db
    .select({ ag: agendamentos, sessao: sessoes, proposta: propostas })
    .from(agendamentos)
    .innerJoin(sessoes, eq(sessoes.id, agendamentos.sessaoId))
    .innerJoin(propostas, eq(propostas.id, agendamentos.propostaId))
    .where(eq(agendamentos.id, id));

  if (!a) {
    throw new ErroNegocio('Marcação não encontrada.');
  }

  return a;
}

/** Minutos já ocupados na sessão por marcações ativas (sem contar uma, se indicada). */
async function minutosUsados(tx: Tx | typeof db, sessaoId: number, excepto?: number): Promise<number> {
  const [r] = await tx
    .select({ total: sql<number>`coalesce(sum(${agendamentos.duracaoMin}), 0)::int` })
    .from(agendamentos)
    .where(
      and(
        eq(agendamentos.sessaoId, sessaoId),
        ne(agendamentos.estado, 'cancelado'),
        excepto ? ne(agendamentos.id, excepto) : undefined,
      ),
    );

  return r.total;
}

const ERRO_TEMPO = 'A sessão não está aberta ou não tem tempo livre suficiente.';

/** Cirurgião e ajudante deste doente (nulo = os da sessão); têm de pertencer ao bloco. */
export type EquipaDoente = { cirurgiaoId: number | null; ajudanteId: number | null };

async function validarEquipaDoente(blocoId: number, e: EquipaDoente) {
  const ids = [e.cirurgiaoId, e.ajudanteId].filter((x): x is number => !!x);

  if (ids.length === 0) {
    return;
  }

  const membros = await db.select({ id: blocoUtilizador.userId }).from(blocoUtilizador).where(and(eq(blocoUtilizador.blocoId, blocoId), inArray(blocoUtilizador.userId, ids)));

  if (new Set(membros.map((m) => m.id)).size !== new Set(ids).size) {
    throw new ErroNegocio('A equipa escolhida tem de pertencer ao bloco.');
  }
}

/** O cirurgião marca um doente da lista numa sessão já existente. */
export async function marcar(userId: number, sessaoId: number, propostaId: number, duracaoMin: number, equipa: EquipaDoente = { cirurgiaoId: null, ajudanteId: null }) {
  const sessao = await carregarSessao(sessaoId);
  await exige(userId, sessao.blocoId, ['cirurgiao', 'coordenacao']);
  await validarEquipaDoente(sessao.blocoId, equipa);

  const [proposta] = await db.select().from(propostas).where(eq(propostas.id, propostaId));

  if (!proposta || proposta.blocoId !== sessao.blocoId || proposta.estado !== 'em_lista') {
    throw new ErroNegocio('A proposta não está em lista neste bloco.');
  }

  const novoId = await db.transaction(async (tx) => {
    const usado = await minutosUsados(tx, sessao.id);

    if (sessao.estado !== 'aberta' || usado + duracaoMin > minutosEntre(sessao.inicio, sessao.fim)) {
      throw new ErroNegocio(ERRO_TEMPO);
    }

    const [{ max }] = await tx
      .select({ max: sql<number>`coalesce(max(${agendamentos.ordem}), 0)::int` })
      .from(agendamentos)
      .where(and(eq(agendamentos.sessaoId, sessao.id), ne(agendamentos.estado, 'cancelado')));

    const [novo] = await tx
      .insert(agendamentos)
      .values({
        propostaId,
        sessaoId: sessao.id,
        ordem: max + 1,
        duracaoMin,
        cirurgiaoId: equipa.cirurgiaoId,
        ajudanteId: equipa.ajudanteId,
        marcadoPor: userId,
      })
      .returning({ id: agendamentos.id });

    await tx.update(propostas).set({ estado: 'agendada' }).where(eq(propostas.id, propostaId));
    await evento(tx, propostaId, 'em_lista', 'agendada', userId);

    return novo.id;
  });

  await registarMarcacao(userId, novoId, 'marcar', 'Doente marcado');
}

/** O cirurgião da marcação (ou a coordenação) pode alterá-la. */
async function exigeAlteracao(userId: number, a: Awaited<ReturnType<typeof carregarAgendamento>>) {
  const perfil = await exige(userId, a.sessao.blocoId, ['cirurgiao', 'coordenacao']);

  if (perfil === 'cirurgiao' && a.ag.marcadoPor !== userId && a.proposta.cirurgiaoId !== userId && a.ag.cirurgiaoId !== userId) {
    throw new ErroNegocio('Só o cirurgião da marcação a pode alterar.');
  }

  if (a.ag.estado === 'cancelado') {
    throw new ErroNegocio('A marcação já foi cancelada.');
  }

  if (a.ag.estado === 'operado') {
    throw new ErroNegocio('O doente já foi operado: desfaça primeiro o registo da cirurgia.');
  }
}

/**
 * Reverte um cancelamento: o doente volta à sessão, "marcado" (a secretária confirma de novo).
 * Só se o doente ainda estiver em lista e a sessão estiver aberta e com tempo livre.
 */
export async function reporMarcacao(userId: number, agendamentoId: number) {
  const a = await carregarAgendamento(agendamentoId);
  const perfil = await exige(userId, a.sessao.blocoId, ['cirurgiao', 'coordenacao', 'secretariado']);

  if (perfil === 'cirurgiao' && a.ag.marcadoPor !== userId && a.proposta.cirurgiaoId !== userId && a.ag.cirurgiaoId !== userId) {
    throw new ErroNegocio('Só o cirurgião da marcação a pode repor.');
  }

  if (a.ag.estado !== 'cancelado') {
    throw new ErroNegocio('Só se repõem marcações canceladas.');
  }

  if (a.proposta.estado !== 'em_lista') {
    throw new ErroNegocio('O doente já não está em lista de espera (foi agendado de novo ou retirado).');
  }

  await db.transaction(async (tx) => {
    const usado = await minutosUsados(tx, a.sessao.id);

    if (a.sessao.estado !== 'aberta' || usado + a.ag.duracaoMin > minutosEntre(a.sessao.inicio, a.sessao.fim)) {
      throw new ErroNegocio(ERRO_TEMPO);
    }

    const [{ max }] = await tx
      .select({ max: sql<number>`coalesce(max(${agendamentos.ordem}), 0)::int` })
      .from(agendamentos)
      .where(and(eq(agendamentos.sessaoId, a.sessao.id), ne(agendamentos.estado, 'cancelado')));

    await tx
      .update(agendamentos)
      .set({ estado: 'marcado', motivoCancelamento: null, decididoPor: null, ordem: max + 1 })
      .where(eq(agendamentos.id, a.ag.id));

    await tx.update(propostas).set({ estado: 'agendada' }).where(eq(propostas.id, a.proposta.id));
    await evento(tx, a.proposta.id, 'em_lista', 'agendada', userId, 'Cancelamento revertido');

    // o aviso de cancelamento deixa de fazer sentido
    await tx
      .update(avisos)
      .set({ lidoEm: sql`now()` })
      .where(and(eq(avisos.tipo, 'marcacao_cancelada'), isNull(avisos.lidoEm), sql`${avisos.dados}->>'agendamentoId' = ${String(a.ag.id)}`));
  });

  await registarMarcacao(userId, a.ag.id, 'repor', 'Cancelamento revertido');
}

/** Muda o cirurgião e o ajudante de um doente marcado (nulo = os da sessão). */
export async function alterarEquipaMarcacao(userId: number, agendamentoId: number, equipa: EquipaDoente) {
  const a = await carregarAgendamento(agendamentoId);
  await exigeAlteracao(userId, a);
  await validarEquipaDoente(a.sessao.blocoId, equipa);

  await db.update(agendamentos).set({ cirurgiaoId: equipa.cirurgiaoId, ajudanteId: equipa.ajudanteId }).where(eq(agendamentos.id, a.ag.id));
  await registarMarcacao(userId, a.ag.id, 'equipa', 'Equipa do doente alterada');
}

/** Muda a sessão ou a duração; volta a "marcado" e a secretária confirma de novo. */
export async function mover(userId: number, agendamentoId: number, sessaoId: number, duracaoMin: number) {
  const a = await carregarAgendamento(agendamentoId);
  await exigeAlteracao(userId, a);

  const nova = await carregarSessao(sessaoId);

  if (nova.blocoId !== a.sessao.blocoId) {
    throw new ErroNegocio('Sessão de outro bloco.');
  }

  await db.transaction(async (tx) => {
    const usado = await minutosUsados(tx, nova.id, a.ag.id);

    if (nova.estado !== 'aberta' || usado + duracaoMin > minutosEntre(nova.inicio, nova.fim)) {
      throw new ErroNegocio(ERRO_TEMPO);
    }

    let ordem = a.ag.ordem;

    if (nova.id !== a.ag.sessaoId) {
      const [{ max }] = await tx
        .select({ max: sql<number>`coalesce(max(${agendamentos.ordem}), 0)::int` })
        .from(agendamentos)
        .where(and(eq(agendamentos.sessaoId, nova.id), ne(agendamentos.estado, 'cancelado')));
      ordem = max + 1;
    }

    await tx
      .update(agendamentos)
      .set({ sessaoId: nova.id, duracaoMin, ordem, estado: 'marcado', decididoPor: null })
      .where(eq(agendamentos.id, a.ag.id));

    await evento(tx, a.proposta.id, 'agendada', 'agendada', userId, `Marcação alterada para a sessão de ${nova.data}`);
  });

  const mudouSessao = nova.id !== a.ag.sessaoId;
  await registarMarcacao(userId, a.ag.id, 'mover', mudouSessao ? `Movido (antes: ${a.sessao.data} ${hhmm(a.sessao.inicio)})` : 'Duração alterada');

  if (mudouSessao && a.sessao.data.slice(0, 7) !== nova.data.slice(0, 7)) {
    await registarAlteracao({ blocoId: a.sessao.blocoId, data: a.sessao.data, userId, acao: 'mover', descricao: `Um doente saiu desta data (movido para ${nova.data})` });
  }
}

/** O cirurgião retira a marcação: o doente volta à lista, sem aviso à secretária. */
export async function retirar(userId: number, agendamentoId: number) {
  const a = await carregarAgendamento(agendamentoId);
  await exigeAlteracao(userId, a);

  await db.transaction(async (tx) => {
    await tx
      .update(agendamentos)
      .set({ estado: 'cancelado', motivoCancelamento: 'Retirada pelo cirurgião', decididoPor: null })
      .where(eq(agendamentos.id, a.ag.id));

    await tx.update(propostas).set({ estado: 'em_lista' }).where(eq(propostas.id, a.proposta.id));
    await evento(tx, a.proposta.id, 'agendada', 'em_lista', userId, 'Marcação retirada pelo cirurgião');
  });

  await registarMarcacao(userId, a.ag.id, 'retirar', 'Marcação retirada pelo cirurgião');
}

/** A secretária (ou a coordenação) acrescenta uma nota à proposta do doente marcado. */
export async function guardarNotas(userId: number, agendamentoId: number, notas: string) {
  const a = await carregarAgendamento(agendamentoId);
  await exige(userId, a.sessao.blocoId, ['secretariado', 'coordenacao']);

  const nova = notas.trim() || null;

  if (nova && nova.length > 2000) {
    throw new ErroNegocio('A nota é demasiado longa.');
  }

  await db.transaction(async (tx) => {
    await tx.update(propostas).set({ notas: nova }).where(eq(propostas.id, a.proposta.id));
    await evento(tx, a.proposta.id, a.proposta.estado, a.proposta.estado, userId, 'Notas atualizadas');
  });
}

export const MODOS_CONFIRMACAO = { telefone: 'Telefone', email: 'Email', mensagem: 'Mensagem' } as const;

/** A secretária confirma com o doente, registando quando e por que meio. */
export async function confirmar(userId: number, agendamentoId: number, data: string, via: string) {
  const a = await carregarAgendamento(agendamentoId);
  await exige(userId, a.sessao.blocoId, ['secretariado', 'coordenacao']);

  if (a.ag.estado !== 'marcado') {
    throw new ErroNegocio('Só se confirmam marcações no estado "marcado".');
  }

  if (!(via in MODOS_CONFIRMACAO)) {
    throw new ErroNegocio('Indique como a confirmação foi feita.');
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data > hoje()) {
    throw new ErroNegocio('Indique a data da confirmação (não pode ser futura).');
  }

  const modo = MODOS_CONFIRMACAO[via as keyof typeof MODOS_CONFIRMACAO];

  await db.update(agendamentos).set({ estado: 'confirmado', decididoPor: userId, confirmadoEm: data, confirmadoVia: via }).where(eq(agendamentos.id, a.ag.id));
  await registarMarcacao(userId, a.ag.id, 'confirmar', `Marcação confirmada em ${data} (${modo.toLowerCase()})`);
}

/** O que realmente aconteceu na cirurgia. */
export type CirurgiaRealizada = { intervencoes: string[]; cirurgiaoId: number; ajudanteId: number | null; anestesistaId: number | null; patologias?: string[] };

async function exigeGestaoDaCirurgia(userId: number, a: Awaited<ReturnType<typeof carregarAgendamento>>) {
  const perfil = await exige(userId, a.sessao.blocoId, ['cirurgiao', 'coordenacao', 'secretariado']);

  if (perfil === 'cirurgiao' && a.ag.marcadoPor !== userId && a.proposta.cirurgiaoId !== userId && a.ag.cirurgiaoId !== userId && a.ag.cirurgiaoRealId !== userId) {
    throw new ErroNegocio('Só o cirurgião do doente pode registar a cirurgia.');
  }
}

/** Corrige o registo de um doente já operado (intervenção e equipa), sem mexer no estado. */
export async function editarCirurgia(userId: number, agendamentoId: number, d: CirurgiaRealizada & { doente: DadosDoente }) {
  const a = await carregarAgendamento(agendamentoId);
  await exige(userId, a.sessao.blocoId, ['admin']);

  if (a.ag.estado !== 'operado') {
    throw new ErroNegocio('Só se editam doentes já registados como operados.');
  }

  const intervencoes = limpar(d.intervencoes);

  if (intervencoes.length === 0) {
    throw new ErroNegocio('Indique a intervenção realizada.');
  }

  const patologias = limpar(d.patologias ?? []);

  if (patologias.length === 0) {
    throw new ErroNegocio('Indique o diagnóstico.');
  }

  const equipa = [d.cirurgiaoId, d.ajudanteId, d.anestesistaId].filter((x): x is number => !!x);
  const membros = await db
    .select({ id: blocoUtilizador.userId })
    .from(blocoUtilizador)
    .where(and(eq(blocoUtilizador.blocoId, a.sessao.blocoId), inArray(blocoUtilizador.userId, equipa)));

  if (new Set(membros.map((m) => m.id)).size !== new Set(equipa).size) {
    throw new ErroNegocio('A equipa escolhida tem de pertencer ao bloco.');
  }

  await db.transaction(async (tx) => {
    const correcao = await corrigirDoente(tx, a.proposta.doenteId, d.doente);

    if (correcao) {
      await evento(tx, a.proposta.id, a.proposta.estado, a.proposta.estado, userId, correcao);
    }

    await tx.update(propostas).set({ patologia: patologias.join('; ') }).where(eq(propostas.id, a.proposta.id));
    await tx.insert(opcoesClinicas).values(patologias.map((nome) => ({ tipo: 'patologia', nome }))).onConflictDoNothing();
    await tx
      .update(agendamentos)
      .set({ intervencaoRealizada: intervencoes.join('; '), cirurgiaoRealId: d.cirurgiaoId, ajudanteRealId: d.ajudanteId, anestesistaRealId: d.anestesistaId })
      .where(eq(agendamentos.id, a.ag.id));

    await tx.insert(opcoesClinicas).values(intervencoes.map((nome) => ({ tipo: 'intervencao', nome }))).onConflictDoNothing();
  });

  await registarMarcacao(userId, a.ag.id, 'editar_operado', `Registo da cirurgia editado (${intervencoes.join('; ')})`);
}

/**
 * No dia da sessão (ou depois): confirma que o doente foi operado, com a equipa e a intervenção realmente feitas.
 * O doente sai da lista de espera (proposta "realizada").
 */
export async function registarCirurgia(userId: number, agendamentoId: number, d: CirurgiaRealizada) {
  const a = await carregarAgendamento(agendamentoId);
  await exigeGestaoDaCirurgia(userId, a);

  if (a.ag.estado === 'operado') {
    throw new ErroNegocio('Este doente já está registado como operado.');
  }

  if (a.ag.estado === 'cancelado') {
    throw new ErroNegocio('A marcação foi cancelada.');
  }

  if (a.sessao.data > hoje()) {
    throw new ErroNegocio('Só se confirma a cirurgia a partir do dia da sessão.');
  }

  const intervencoes = limpar(d.intervencoes);

  if (intervencoes.length === 0) {
    throw new ErroNegocio('Indique a intervenção realizada.');
  }

  const equipa = [d.cirurgiaoId, d.ajudanteId, d.anestesistaId].filter((x): x is number => !!x);
  const membros = await db
    .select({ id: blocoUtilizador.userId })
    .from(blocoUtilizador)
    .where(and(eq(blocoUtilizador.blocoId, a.sessao.blocoId), inArray(blocoUtilizador.userId, equipa)));

  if (new Set(membros.map((m) => m.id)).size !== new Set(equipa).size) {
    throw new ErroNegocio('A equipa escolhida tem de pertencer ao bloco.');
  }

  await db.transaction(async (tx) => {
    await tx
      .update(agendamentos)
      .set({
        estado: 'operado',
        realizadaEm: sql`now()`,
        realizadaPor: userId,
        intervencaoRealizada: intervencoes.join('; '),
        cirurgiaoRealId: d.cirurgiaoId,
        ajudanteRealId: d.ajudanteId,
        anestesistaRealId: d.anestesistaId,
      })
      .where(eq(agendamentos.id, a.ag.id));

    await tx.update(propostas).set({ estado: 'realizada' }).where(eq(propostas.id, a.proposta.id));
    await tx.insert(opcoesClinicas).values(intervencoes.map((nome) => ({ tipo: 'intervencao', nome }))).onConflictDoNothing();
    await evento(tx, a.proposta.id, 'agendada', 'realizada', userId, `Cirurgia realizada: ${intervencoes.join('; ')}`);
  });

  await registarMarcacao(userId, a.ag.id, 'operado', `Cirurgia confirmada (${intervencoes.join('; ')})`);
}

/** Desfaz o registo da cirurgia: a marcação volta a "confirmado" (se já tinha sido confirmada) ou "marcado". */
export async function desfazerCirurgia(userId: number, agendamentoId: number) {
  const a = await carregarAgendamento(agendamentoId);
  await exige(userId, a.sessao.blocoId, ['admin']);

  if (a.ag.estado !== 'operado') {
    throw new ErroNegocio('Só se desfaz o registo de doentes operados.');
  }

  await db.transaction(async (tx) => {
    await tx
      .update(agendamentos)
      .set({
        estado: a.ag.decididoPor ? 'confirmado' : 'marcado',
        realizadaEm: null,
        realizadaPor: null,
        intervencaoRealizada: null,
        cirurgiaoRealId: null,
        ajudanteRealId: null,
        anestesistaRealId: null,
      })
      .where(eq(agendamentos.id, a.ag.id));

    await tx.update(propostas).set({ estado: 'agendada' }).where(eq(propostas.id, a.proposta.id));
    await evento(tx, a.proposta.id, 'realizada', 'agendada', userId, 'Registo da cirurgia desfeito');
  });

  await registarMarcacao(userId, a.ag.id, 'desfazer_operado', 'Registo da cirurgia desfeito');
}

/**
 * Reorganiza a ordem do dia: `ids` são as marcações ativas da sessão, pela nova ordem.
 * Coordenação e secretariado, ou o cirurgião da sessão.
 */
export async function reordenarSessao(userId: number, sessaoId: number, ids: number[]) {
  const sessao = await carregarSessao(sessaoId);
  const perfil = await exige(userId, sessao.blocoId, ['coordenacao', 'secretariado', 'cirurgiao']);

  if (perfil === 'cirurgiao' && sessao.cirurgiaoId !== userId) {
    throw new ErroNegocio('Só o cirurgião da sessão, a secretaria ou a coordenação podem reordenar.');
  }

  await db.transaction(async (tx) => {
    const ativas = await tx
      .select({ id: agendamentos.id })
      .from(agendamentos)
      .where(and(eq(agendamentos.sessaoId, sessaoId), ne(agendamentos.estado, 'cancelado')));

    if (ativas.length !== ids.length || new Set(ids).size !== ids.length || !ativas.every((a) => ids.includes(a.id))) {
      throw new ErroNegocio('A lista mudou entretanto. Atualize a página e tente de novo.');
    }

    for (const [i, id] of ids.entries()) {
      await tx.update(agendamentos).set({ ordem: i + 1 }).where(eq(agendamentos.id, id));
    }
  });

  await registarAlteracao({ blocoId: sessao.blocoId, data: sessao.data, userId, acao: 'ordem', descricao: `Ordem do dia alterada · ${sessao.data} ${hhmm(sessao.inicio)}–${hhmm(sessao.fim)}` });
}

/** Reverte uma confirmação: a marcação volta a "marcado". */
export async function desconfirmar(userId: number, agendamentoId: number) {
  const a = await carregarAgendamento(agendamentoId);
  await exige(userId, a.sessao.blocoId, ['secretariado', 'coordenacao']);

  if (a.ag.estado !== 'confirmado') {
    throw new ErroNegocio('Só se desfazem confirmações de marcações confirmadas.');
  }

  await db.update(agendamentos).set({ estado: 'marcado', decididoPor: null, confirmadoEm: null, confirmadoVia: null }).where(eq(agendamentos.id, a.ag.id));
  await registarMarcacao(userId, a.ag.id, 'desconfirmar', 'Confirmação desfeita');
}

/** A secretária cancela: o cirurgião é avisado na app e o doente volta à lista (ou sai dela, se `voltarLista` for falso). */
export async function cancelar(userId: number, agendamentoId: number, motivo: string, voltarLista = true) {
  const a = await carregarAgendamento(agendamentoId);
  await exige(userId, a.sessao.blocoId, ['secretariado', 'coordenacao']);

  if (a.ag.estado === 'cancelado') {
    throw new ErroNegocio('A marcação já foi cancelada.');
  }

  if (a.ag.estado === 'operado') {
    throw new ErroNegocio('O doente já foi operado: desfaça primeiro o registo da cirurgia.');
  }

  const [doente] = await db.select().from(doentes).where(eq(doentes.id, a.proposta.doenteId));

  await db.transaction(async (tx) => {
    await tx
      .update(agendamentos)
      .set({ estado: 'cancelado', motivoCancelamento: motivo, decididoPor: userId })
      .where(eq(agendamentos.id, a.ag.id));

    const novoEstado = voltarLista ? 'em_lista' : 'retirada';
    await tx.update(propostas).set({ estado: novoEstado }).where(eq(propostas.id, a.proposta.id));
    await evento(tx, a.proposta.id, 'agendada', novoEstado, userId, `Marcação cancelada${voltarLista ? '' : ' (fora da lista de espera)'}: ${motivo}`);

    await tx.insert(avisos).values({
      userId: a.proposta.cirurgiaoId,
      tipo: 'marcacao_cancelada',
      dados: {
        agendamentoId: a.ag.id,
        doente: doente.nome,
        processo: doente.numeroProcesso,
        intervencao: a.proposta.intervencao,
        dataSessao: a.sessao.data,
        motivo,
      },
    });
  });

  await registarMarcacao(userId, a.ag.id, 'cancelar', `Marcação cancelada (${motivo})${voltarLista ? '' : ' · não volta à lista de espera'}`);
}

/** Coordenação, admin de bloco, ou o cirurgião da proposta (o secretariado não edita nem remove doentes). */
async function exigeGestaoDaProposta(userId: number, propostaId: number) {
  const [p] = await db.select().from(propostas).where(eq(propostas.id, propostaId));

  if (!p) {
    throw new ErroNegocio('Proposta não encontrada.');
  }

  const perfil = await exige(userId, p.blocoId);

  if (!['coordenacao', 'admin'].includes(perfil) && !(perfil === 'cirurgiao' && p.cirurgiaoId === userId)) {
    throw new ErroNegocio('Sem permissão para esta operação.');
  }

  return p;
}

/** Tira da lista de espera (estado "retirada", com motivo e histórico). */
export async function removerDaLista(userId: number, propostaId: number, motivo: string) {
  await exigeGestaoDaProposta(userId, propostaId);

  if (!motivo.trim()) {
    throw new ErroNegocio('Indique o motivo.');
  }

  await db.transaction(async (tx) => {
    const r = await tx
      .update(propostas)
      .set({ estado: 'retirada' })
      .where(and(eq(propostas.id, propostaId), eq(propostas.estado, 'em_lista')))
      .returning({ id: propostas.id });

    if (r.length === 0) {
      throw new ErroNegocio('Só se retiram doentes que estão em lista de espera (não agendados).');
    }

    await evento(tx, propostaId, 'em_lista', 'retirada', userId, `Retirado da lista: ${motivo.trim()}`);
  });
}

export type EdicaoProposta = Pick<NovaProposta, 'origem' | 'patologias' | 'intervencoes' | 'prioridadeId' | 'duracaoEstimadaMin' | 'notas' | 'dataLimite' | 'cirurgiaoId' | 'ajudanteId'>;

/** Edita uma proposta em lista de espera ou já agendada. */
export async function editarProposta(userId: number, propostaId: number, d: EdicaoProposta & { doente: DadosDoente }) {
  const atual = await exigeGestaoDaProposta(userId, propostaId);
  await validarEquipaDoente(atual.blocoId, { cirurgiaoId: d.cirurgiaoId, ajudanteId: d.ajudanteId });

  const origem = d.origem.replaceAll(';', ',').trim();

  if (!origem) {
    throw new ErroNegocio('Indique a origem.');
  }

  const patologias = limpar(d.patologias);
  const intervencoes = limpar(d.intervencoes);

  if (patologias.length === 0 || intervencoes.length === 0) {
    throw new ErroNegocio('Indique pelo menos uma patologia e uma intervenção.');
  }

  await db.transaction(async (tx) => {
    const r = await tx
      .update(propostas)
      .set({
        origem,
        patologia: patologias.join('; '),
        intervencao: intervencoes.join('; '),
        prioridadeId: d.prioridadeId,
        duracaoEstimadaMin: d.duracaoEstimadaMin,
        notas: d.notas.trim() || null,
        dataLimite: limiteSigic(origem, d.dataLimite),
        cirurgiaoId: d.cirurgiaoId,
        ajudanteId: d.ajudanteId,
      })
      .where(and(eq(propostas.id, propostaId), inArray(propostas.estado, ['em_lista', 'agendada'])))
      .returning({ id: propostas.id });

    if (r.length === 0) {
      throw new ErroNegocio('Só se editam propostas em lista de espera ou agendadas.');
    }

    await tx
      .insert(opcoesClinicas)
      .values([
        { tipo: 'origem', nome: origem },
        ...patologias.map((nome) => ({ tipo: 'patologia', nome })),
        ...intervencoes.map((nome) => ({ tipo: 'intervencao', nome })),
      ])
      .onConflictDoNothing();

    const correcao = await corrigirDoente(tx, atual.doenteId, d.doente);

    await evento(tx, propostaId, atual.estado, atual.estado, userId, correcao ? `Proposta editada. ${correcao}` : 'Proposta editada');
  });
}

/* ---------- Sessões e horários (coordenação) ---------- */

export type DadosSessao = {
  blocoId: number;
  data: string;
  inicio: string;
  fim: string;
  cirurgiaoId: number;
  ajudanteId: number | null;
  anestesistaId: number | null;
};

export async function criarSessaoAvulsa(userId: number, d: DadosSessao) {
  await exige(userId, d.blocoId, ['coordenacao']);

  if (d.fim <= d.inicio) {
    throw new ErroNegocio('A hora de fim tem de ser depois da de início.');
  }

  const conflitos = await procurarSessoes({ data: d.data, inicio: d.inicio, fim: d.fim, ids: equipaIds(d) });

  if (conflitos.length > 0) {
    throw new ErroNegocio(`Há alguém da equipa em sessão sobreposta: ${descreve(conflitos)}.`);
  }

  await db.insert(sessoes).values({ ...d, origem: 'avulsa', estado: 'aberta' });
  await registarAlteracao({ blocoId: d.blocoId, data: d.data, userId, acao: 'sessao_criada', descricao: `Sessão avulsa criada · ${d.data} ${hhmm(d.inicio)}–${hhmm(d.fim)}` });
}

export async function alterarEstadoSessao(userId: number, sessaoId: number, estado: 'aberta' | 'libertada' | 'fechada') {
  const s = await carregarSessao(sessaoId);
  await exige(userId, s.blocoId, ['coordenacao']);
  await db.update(sessoes).set({ estado }).where(eq(sessoes.id, sessaoId));
  await registarAlteracao({ blocoId: s.blocoId, data: s.data, userId, acao: 'sessao_estado', descricao: `Sessão ${estado === 'aberta' ? 'reaberta' : estado} · ${s.data} ${hhmm(s.inicio)}–${hhmm(s.fim)}` });
}

/** Edita uma sessão. A data só muda nas avulsas (as de horário regeneram-se pela data original). */
export async function editarSessao(userId: number, id: number, d: Omit<DadosSessao, 'blocoId'>) {
  const s = await carregarSessao(id);
  await exige(userId, s.blocoId, ['coordenacao']);

  if (d.fim <= d.inicio) {
    throw new ErroNegocio('A hora de fim tem de ser depois da de início.');
  }

  if (s.modeloSessaoId && d.data !== s.data) {
    throw new ErroNegocio('A data de uma sessão de horário não pode mudar; crie uma sessão avulsa ou liberte esta.');
  }

  if ((await minutosUsados(db, id)) > minutosEntre(d.inicio, d.fim)) {
    throw new ErroNegocio('A nova duração é menor do que o tempo já marcado nesta sessão.');
  }

  const conflitos = await procurarSessoes({ data: d.data, inicio: d.inicio, fim: d.fim, ids: equipaIds(d), ignorar: id });

  if (conflitos.length > 0) {
    throw new ErroNegocio(`Há alguém da equipa em sessão sobreposta: ${descreve(conflitos)}.`);
  }

  await db.update(sessoes).set(d).where(eq(sessoes.id, id));

  const antes = `${s.data} ${hhmm(s.inicio)}–${hhmm(s.fim)}`;
  const depois = `${d.data} ${hhmm(d.inicio)}–${hhmm(d.fim)}`;
  await registarAlteracao({ blocoId: s.blocoId, data: d.data, userId, acao: 'sessao_editada', descricao: antes === depois ? `Equipa da sessão alterada · ${depois}` : `Sessão editada: ${antes} → ${depois}` });

  if (s.data.slice(0, 7) !== d.data.slice(0, 7)) {
    await registarAlteracao({ blocoId: s.blocoId, data: s.data, userId, acao: 'sessao_editada', descricao: `Sessão passou para ${d.data}: ${antes}` });
  }
}

/** Apaga uma sessão avulsa (ou sem horário associado) sem marcações ativas (as canceladas apagam-se com ela). */
export async function apagarSessao(userId: number, id: number) {
  const s = await carregarSessao(id);
  await exige(userId, s.blocoId, ['coordenacao']);

  await db.transaction(async (tx) => {
    if ((await minutosUsados(tx, id)) > 0) {
      throw new ErroNegocio('A sessão tem doentes marcados. Cancele ou retire as marcações primeiro.');
    }

    await tx.delete(agendamentos).where(eq(agendamentos.sessaoId, id));

    // sessão de horário: lembra a data para o gerador não a recriar
    if (s.modeloSessaoId) {
      await tx.insert(sessoesIgnoradas).values({ modeloSessaoId: s.modeloSessaoId, data: s.data }).onConflictDoNothing();
    }

    await tx.delete(sessoes).where(eq(sessoes.id, id));
  });

  await registarAlteracao({ blocoId: s.blocoId, data: s.data, userId, acao: 'sessao_apagada', descricao: `Sessão apagada · ${s.data} ${hhmm(s.inicio)}–${hhmm(s.fim)}` });
}

export async function criarHorario(userId: number, d: Omit<DadosSessao, 'data'> & { diaSemana: number }) {
  await exige(userId, d.blocoId, ['coordenacao']);

  if (d.fim <= d.inicio) {
    throw new ErroNegocio('A hora de fim tem de ser depois da de início.');
  }

  const conflitos = await procurarModelos({ diaSemana: d.diaSemana, inicio: d.inicio, fim: d.fim, ids: equipaIds(d) });

  if (conflitos.length > 0) {
    throw new ErroNegocio(`Há alguém da equipa noutro horário sobreposto: ${descreve(conflitos)}.`);
  }

  await db.insert(modelosSessao).values({ ...d, ativo: true });
}

async function carregarModelo(id: number) {
  const [m] = await db.select().from(modelosSessao).where(eq(modelosSessao.id, id));

  if (!m) {
    throw new ErroNegocio('Horário não encontrado.');
  }

  return m;
}

export async function ativarHorario(userId: number, id: number, ativo: boolean) {
  const m = await carregarModelo(id);
  await exige(userId, m.blocoId, ['coordenacao']);
  await db.update(modelosSessao).set({ ativo }).where(eq(modelosSessao.id, id));
}

/** As sessões já geradas mantêm-se, sem ligação ao modelo. */
export async function removerHorario(userId: number, id: number) {
  const m = await carregarModelo(id);
  await exige(userId, m.blocoId, ['coordenacao']);
  await db.delete(modelosSessao).where(eq(modelosSessao.id, id));
}

/**
 * Converte os modelos semanais ativos em sessões datadas, nas próximas semanas.
 * Idempotente; salta (e devolve) as sessões em conflito de equipa.
 */
export async function gerarSessoes(
  o: { semanas?: number; inicio?: string; blocoId?: number; userId?: number | null } = {},
): Promise<{ criadas: number; ignoradas: string[] }> {
  const modelos = await db
    .select()
    .from(modelosSessao)
    .where(and(eq(modelosSessao.ativo, true), o.blocoId ? eq(modelosSessao.blocoId, o.blocoId) : undefined));
  const inicio = o.inicio ?? hoje();
  const fim = somarDias(inicio, (o.semanas ?? 8) * 7);
  let criadas = 0;
  const ignoradas: string[] = [];
  const criadasPorMes = new Map<string, { blocoId: number; mes: string; n: number }>();

  for (const m of modelos) {
    for (let dia = inicio; dia <= fim; dia = somarDias(dia, 1)) {
      if (diaSemanaIso(dia) !== m.diaSemana) {
        continue;
      }

      const [existe] = await db
        .select({ id: sessoes.id })
        .from(sessoes)
        .where(and(eq(sessoes.modeloSessaoId, m.id), eq(sessoes.data, dia)));

      if (existe) {
        continue;
      }

      const [ignorada] = await db
        .select({ id: sessoesIgnoradas.data })
        .from(sessoesIgnoradas)
        .where(and(eq(sessoesIgnoradas.modeloSessaoId, m.id), eq(sessoesIgnoradas.data, dia)));

      if (ignorada) {
        continue;
      }

      const conflitos = await procurarSessoes({ data: dia, inicio: m.inicio, fim: m.fim, ids: equipaIds(m) });

      if (conflitos.length > 0) {
        ignoradas.push(`${dia}: ${descreve(conflitos)}`);
        continue;
      }

      await db
        .insert(sessoes)
        .values({
          blocoId: m.blocoId,
          modeloSessaoId: m.id,
          data: dia,
          inicio: m.inicio,
          fim: m.fim,
          cirurgiaoId: m.cirurgiaoId,
          ajudanteId: m.ajudanteId,
          anestesistaId: m.anestesistaId,
          origem: 'modelo',
          estado: 'aberta',
        })
        .onConflictDoNothing();
      criadas += 1;

      const chave = `${m.blocoId}|${dia.slice(0, 7)}`;
      const c = criadasPorMes.get(chave) ?? { blocoId: m.blocoId, mes: dia.slice(0, 7), n: 0 };
      c.n += 1;
      criadasPorMes.set(chave, c);
    }
  }

  for (const c of criadasPorMes.values()) {
    await registarAlteracao({ blocoId: c.blocoId, data: `${c.mes}-01`, userId: o.userId ?? null, acao: 'geracao', descricao: `${c.n} ${c.n === 1 ? 'sessão gerada' : 'sessões geradas'} a partir dos horários${o.userId ? '' : ' (automático)'}` });
  }

  return { criadas, ignoradas };
}

/** Só a coordenação pode pedir a geração à mão. */
export async function gerarSessoesDoBloco(userId: number, blocoId: number, inicio: string, semanas: number) {
  await exige(userId, blocoId, ['coordenacao']);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || inicio < hoje()) {
    throw new ErroNegocio('Indique uma data de início igual ou posterior a hoje.');
  }

  if (!Number.isInteger(semanas) || semanas < 1 || semanas > 52) {
    throw new ErroNegocio('O número de semanas deve estar entre 1 e 52.');
  }

  return gerarSessoes({ inicio, semanas, blocoId, userId });
}

export async function marcarAvisoLido(userId: number, avisoId: number) {
  await db
    .update(avisos)
    .set({ lidoEm: new Date() })
    .where(and(eq(avisos.id, avisoId), eq(avisos.userId, userId), inArray(avisos.tipo, ['marcacao_cancelada'])));
}
