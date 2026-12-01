-- Esquema inicial do módulo de agendamento dos blocos (Postgres / Neon).
-- Espelha src/db/schema.ts. Aplicar uma vez: psql "$DATABASE_URL" -f db/0000_init.sql

CREATE TABLE users (
  id            serial PRIMARY KEY,
  email         text NOT NULL UNIQUE,
  nome          text NOT NULL,
  password_hash text NOT NULL,
  ativo         boolean NOT NULL DEFAULT true,
  criado_em     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE doentes (
  id               serial PRIMARY KEY,
  nome             text NOT NULL,
  numero_processo  text NOT NULL UNIQUE,
  criado_em        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE blocos (
  id          serial PRIMARY KEY,
  nome        text NOT NULL,
  instituicao text NOT NULL
);

CREATE TABLE bloco_utilizador (
  id       serial PRIMARY KEY,
  bloco_id integer NOT NULL REFERENCES blocos(id) ON DELETE CASCADE,
  user_id  integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  perfil   text NOT NULL,
  UNIQUE (bloco_id, user_id)
);

CREATE TABLE prioridades (
  id         serial PRIMARY KEY,
  codigo     text NOT NULL UNIQUE,
  nome       text NOT NULL,
  oncologica boolean NOT NULL DEFAULT false,
  ordem      smallint NOT NULL DEFAULT 0
);

CREATE TABLE propostas_cirurgicas (
  id                   serial PRIMARY KEY,
  doente_id            integer NOT NULL REFERENCES doentes(id),
  cirurgiao_id         integer NOT NULL REFERENCES users(id),
  bloco_id             integer NOT NULL REFERENCES blocos(id),
  data_consulta        date NOT NULL,
  origem               text NOT NULL,
  patologia            text NOT NULL,
  intervencao          text NOT NULL,
  regime               text NOT NULL,
  prioridade_id        integer NOT NULL REFERENCES prioridades(id),
  data_inscricao       date NOT NULL,
  duracao_estimada_min smallint,
  estado               text NOT NULL DEFAULT 'em_lista',
  criado_em            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX propostas_bloco_estado_idx ON propostas_cirurgicas (bloco_id, estado);
CREATE INDEX propostas_cirurgiao_idx ON propostas_cirurgicas (cirurgiao_id);

CREATE TABLE proposta_eventos (
  id          serial PRIMARY KEY,
  proposta_id integer NOT NULL REFERENCES propostas_cirurgicas(id) ON DELETE CASCADE,
  estado_de   text,
  estado_para text NOT NULL,
  user_id     integer REFERENCES users(id) ON DELETE SET NULL,
  data_hora   timestamptz NOT NULL DEFAULT now(),
  nota        text
);
CREATE INDEX proposta_eventos_proposta_idx ON proposta_eventos (proposta_id);

CREATE TABLE modelos_sessao (
  id             serial PRIMARY KEY,
  bloco_id       integer NOT NULL REFERENCES blocos(id) ON DELETE CASCADE,
  dia_semana     smallint NOT NULL CHECK (dia_semana BETWEEN 1 AND 7),
  inicio         time NOT NULL,
  fim            time NOT NULL CHECK (fim > inicio),
  cirurgiao_id   integer NOT NULL REFERENCES users(id),
  ajudante_id    integer REFERENCES users(id) ON DELETE SET NULL,
  anestesista_id integer REFERENCES users(id) ON DELETE SET NULL,
  ativo          boolean NOT NULL DEFAULT true
);

CREATE TABLE sessoes_operatorias (
  id               serial PRIMARY KEY,
  bloco_id         integer NOT NULL REFERENCES blocos(id),
  modelo_sessao_id integer REFERENCES modelos_sessao(id) ON DELETE SET NULL,
  data             date NOT NULL,
  inicio           time NOT NULL,
  fim              time NOT NULL CHECK (fim > inicio),
  cirurgiao_id     integer NOT NULL REFERENCES users(id),
  ajudante_id      integer REFERENCES users(id) ON DELETE SET NULL,
  anestesista_id   integer REFERENCES users(id) ON DELETE SET NULL,
  origem           text NOT NULL DEFAULT 'modelo',
  estado           text NOT NULL DEFAULT 'aberta',
  UNIQUE (modelo_sessao_id, data)
);
CREATE INDEX sessoes_bloco_data_idx ON sessoes_operatorias (bloco_id, data);

CREATE TABLE agendamentos (
  id                   serial PRIMARY KEY,
  proposta_id          integer NOT NULL REFERENCES propostas_cirurgicas(id),
  sessao_id            integer NOT NULL REFERENCES sessoes_operatorias(id),
  ordem                smallint NOT NULL DEFAULT 1,
  hora_prevista        time,
  duracao_min          smallint NOT NULL,
  estado               text NOT NULL DEFAULT 'marcado',
  motivo_cancelamento  text,
  marcado_por          integer NOT NULL REFERENCES users(id),
  decidido_por         integer REFERENCES users(id) ON DELETE SET NULL,
  criado_em            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX agendamentos_sessao_ordem_idx ON agendamentos (sessao_id, ordem);
CREATE INDEX agendamentos_proposta_estado_idx ON agendamentos (proposta_id, estado);
-- Um doente só pode ter uma marcação ativa de cada vez.
CREATE UNIQUE INDEX agendamentos_proposta_ativa_uq ON agendamentos (proposta_id) WHERE estado <> 'cancelado';

CREATE TABLE agendamento_equipa (
  id             serial PRIMARY KEY,
  agendamento_id integer NOT NULL REFERENCES agendamentos(id) ON DELETE CASCADE,
  user_id        integer NOT NULL REFERENCES users(id),
  funcao         text NOT NULL,
  UNIQUE (agendamento_id, user_id)
);

CREATE TABLE avisos (
  id        serial PRIMARY KEY,
  user_id   integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tipo      text NOT NULL,
  dados     jsonb NOT NULL,
  lido_em   timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX avisos_user_lido_idx ON avisos (user_id, lido_em);
