import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  smallint,
  text,
  time,
  timestamp,
  primaryKey,
  unique,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').unique(), // vazio = profissional sem acesso à app
  nome: text('nome').notNull(),
  passwordHash: text('password_hash'),
  ativo: boolean('ativo').notNull().default(true),
  isAdmin: boolean('is_admin').notNull().default(false), // gere utilizadores, perfis e blocos
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
});

export const doentes = pgTable('doentes', {
  id: serial('id').primaryKey(),
  nome: text('nome').notNull(),
  numeroProcesso: text('numero_processo').notNull().unique(),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
});

export const blocos = pgTable('blocos', {
  id: serial('id').primaryKey(),
  nome: text('nome').notNull(),
  instituicao: text('instituicao').notNull(),
});

export const blocoUtilizador = pgTable(
  'bloco_utilizador',
  {
    id: serial('id').primaryKey(),
    blocoId: integer('bloco_id').notNull().references(() => blocos.id, { onDelete: 'cascade' }),
    userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    perfil: text('perfil').notNull(), // cirurgiao, secretariado, coordenacao, enfermagem, admin
  },
  (t) => [unique().on(t.blocoId, t.userId)],
);

export const prioridades = pgTable('prioridades', {
  id: serial('id').primaryKey(),
  codigo: text('codigo').notNull().unique(),
  nome: text('nome').notNull(),
  oncologica: boolean('oncologica').notNull().default(false),
  ordem: smallint('ordem').notNull().default(0), // menor = mais prioritário
});

export const propostas = pgTable(
  'propostas_cirurgicas',
  {
    id: serial('id').primaryKey(),
    doenteId: integer('doente_id').notNull().references(() => doentes.id),
    cirurgiaoId: integer('cirurgiao_id').notNull().references(() => users.id),
    ajudanteId: integer('ajudante_id').references(() => users.id, { onDelete: 'set null' }),
    blocoId: integer('bloco_id').notNull().references(() => blocos.id),
    dataConsulta: date('data_consulta', { mode: 'string' }).notNull(),
    origem: text('origem').notNull(),
    patologia: text('patologia').notNull(),
    intervencao: text('intervencao').notNull(),
    regime: text('regime'), // já não usado (antes: ambulatorio, internado)
    prioridadeId: integer('prioridade_id').notNull().references(() => prioridades.id),
    dataInscricao: date('data_inscricao', { mode: 'string' }).notNull(),
    duracaoEstimadaMin: smallint('duracao_estimada_min'),
    notas: text('notas'),
    dataLimite: date('data_limite', { mode: 'string' }), // limite do SIGIC (só nas propostas dessa origem)
    estado: text('estado').notNull().default('em_lista'), // rascunho, em_lista, agendada, realizada, cancelada, retirada
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.blocoId, t.estado), index().on(t.cirurgiaoId)],
);

export const propostaEventos = pgTable(
  'proposta_eventos',
  {
    id: serial('id').primaryKey(),
    propostaId: integer('proposta_id').notNull().references(() => propostas.id, { onDelete: 'cascade' }),
    estadoDe: text('estado_de'),
    estadoPara: text('estado_para').notNull(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    dataHora: timestamp('data_hora', { withTimezone: true }).notNull().defaultNow(),
    nota: text('nota'),
  },
  (t) => [index().on(t.propostaId)],
);

export const modelosSessao = pgTable('modelos_sessao', {
  id: serial('id').primaryKey(),
  blocoId: integer('bloco_id').notNull().references(() => blocos.id, { onDelete: 'cascade' }),
  diaSemana: smallint('dia_semana').notNull(), // 1 = segunda ... 7 = domingo
  inicio: time('inicio').notNull(),
  fim: time('fim').notNull(),
  cirurgiaoId: integer('cirurgiao_id').notNull().references(() => users.id),
  ajudanteId: integer('ajudante_id').references(() => users.id, { onDelete: 'set null' }),
  anestesistaId: integer('anestesista_id').references(() => users.id, { onDelete: 'set null' }),
  ativo: boolean('ativo').notNull().default(true),
});

/** Datas de sessões de horário apagadas à mão: o gerador não as volta a criar. */
export const sessoesIgnoradas = pgTable(
  'sessoes_ignoradas',
  {
    modeloSessaoId: integer('modelo_sessao_id').notNull().references(() => modelosSessao.id, { onDelete: 'cascade' }),
    data: date('data', { mode: 'string' }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.modeloSessaoId, t.data] })],
);

export const sessoes = pgTable(
  'sessoes_operatorias',
  {
    id: serial('id').primaryKey(),
    blocoId: integer('bloco_id').notNull().references(() => blocos.id),
    modeloSessaoId: integer('modelo_sessao_id').references(() => modelosSessao.id, { onDelete: 'set null' }),
    data: date('data', { mode: 'string' }).notNull(),
    inicio: time('inicio').notNull(),
    fim: time('fim').notNull(),
    cirurgiaoId: integer('cirurgiao_id').notNull().references(() => users.id),
    ajudanteId: integer('ajudante_id').references(() => users.id, { onDelete: 'set null' }),
    anestesistaId: integer('anestesista_id').references(() => users.id, { onDelete: 'set null' }),
    origem: text('origem').notNull().default('modelo'), // modelo, avulsa
    estado: text('estado').notNull().default('aberta'), // aberta, libertada, fechada
  },
  (t) => [unique().on(t.modeloSessaoId, t.data), index().on(t.blocoId, t.data)],
);

export const agendamentos = pgTable(
  'agendamentos',
  {
    id: serial('id').primaryKey(),
    propostaId: integer('proposta_id').notNull().references(() => propostas.id),
    sessaoId: integer('sessao_id').notNull().references(() => sessoes.id),
    ordem: smallint('ordem').notNull().default(1),
    horaPrevista: time('hora_prevista'),
    duracaoMin: smallint('duracao_min').notNull(),
    estado: text('estado').notNull().default('marcado'), // marcado, confirmado, operado, cancelado
    motivoCancelamento: text('motivo_cancelamento'),
    // confirmação com o doente: quando e por que meio (telefone, email, mensagem)
    confirmadoEm: date('confirmado_em'),
    confirmadoVia: text('confirmado_via'),
    // confirmação de que o doente foi operado: o que realmente aconteceu
    realizadaEm: timestamp('realizada_em', { withTimezone: true }),
    realizadaPor: integer('realizada_por').references(() => users.id, { onDelete: 'set null' }),
    intervencaoRealizada: text('intervencao_realizada'),
    cirurgiaoRealId: integer('cirurgiao_real_id').references(() => users.id, { onDelete: 'set null' }),
    ajudanteRealId: integer('ajudante_real_id').references(() => users.id, { onDelete: 'set null' }),
    anestesistaRealId: integer('anestesista_real_id').references(() => users.id, { onDelete: 'set null' }),
    // equipa deste doente; nulo = a da sessão
    cirurgiaoId: integer('cirurgiao_id').references(() => users.id, { onDelete: 'set null' }),
    ajudanteId: integer('ajudante_id').references(() => users.id, { onDelete: 'set null' }),
    marcadoPor: integer('marcado_por').notNull().references(() => users.id),
    decididoPor: integer('decidido_por').references(() => users.id, { onDelete: 'set null' }),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.sessaoId, t.ordem), index().on(t.propostaId, t.estado)],
);

export const agendamentoEquipa = pgTable(
  'agendamento_equipa',
  {
    id: serial('id').primaryKey(),
    agendamentoId: integer('agendamento_id').notNull().references(() => agendamentos.id, { onDelete: 'cascade' }),
    userId: integer('user_id').notNull().references(() => users.id),
    funcao: text('funcao').notNull(), // cirurgiao, ajudante, anestesista, enfermeiro
  },
  (t) => [unique().on(t.agendamentoId, t.userId)],
);

/** Avisos na app (ex.: marcação cancelada pela secretária). */
export const avisos = pgTable(
  'avisos',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    tipo: text('tipo').notNull(),
    dados: jsonb('dados').notNull(),
    lidoEm: timestamp('lido_em', { withTimezone: true }),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.userId, t.lidoEm)],
);

/** Catálogo de patologias e intervenções, que cresce à medida que os cirurgiões acrescentam. */
export const opcoesClinicas = pgTable(
  'opcoes_clinicas',
  {
    id: serial('id').primaryKey(),
    tipo: text('tipo').notNull(), // patologia, intervencao
    nome: text('nome').notNull(),
  },
  (t) => [unique().on(t.tipo, t.nome)],
);

/** Registo de cada alteração à escala (sessões e marcações), organizado por mês. */
export const registoAlteracoes = pgTable(
  'registo_alteracoes',
  {
    id: serial('id').primaryKey(),
    blocoId: integer('bloco_id').notNull().references(() => blocos.id, { onDelete: 'cascade' }),
    mes: text('mes').notNull(), // AAAA-MM
    data: date('data', { mode: 'string' }),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }), // nulo = automático
    acao: text('acao').notNull(),
    descricao: text('descricao').notNull(),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.blocoId, t.mes, t.criadoEm)],
);

/** Versões guardadas da escala de um mês (sessões e marcações), para consultar e restaurar. */
export const versoesEscala = pgTable(
  'versoes_escala',
  {
    id: serial('id').primaryKey(),
    blocoId: integer('bloco_id').notNull().references(() => blocos.id, { onDelete: 'cascade' }),
    mes: text('mes').notNull(),
    nome: text('nome').notNull(),
    automatica: boolean('automatica').notNull().default(false),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    criadaEm: timestamp('criada_em', { withTimezone: true }).notNull().defaultNow(),
    nSessoes: integer('n_sessoes').notNull(),
    nDoentes: integer('n_doentes').notNull(),
    dados: jsonb('dados').notNull(),
  },
  (t) => [index().on(t.blocoId, t.mes, t.criadaEm)],
);
