-- Registo das alterações à escala (por mês) e versões guardadas da escala de cada mês.
CREATE TABLE registo_alteracoes (
  id         serial PRIMARY KEY,
  bloco_id   integer NOT NULL REFERENCES blocos(id) ON DELETE CASCADE,
  mes        text NOT NULL,                -- AAAA-MM da data afetada
  data       date,                         -- dia da sessão afetada
  user_id    integer REFERENCES users(id) ON DELETE SET NULL,  -- nulo = automático
  acao       text NOT NULL,
  descricao  text NOT NULL,
  criado_em  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX registo_bloco_mes_idx ON registo_alteracoes (bloco_id, mes, criado_em DESC);

CREATE TABLE versoes_escala (
  id          serial PRIMARY KEY,
  bloco_id    integer NOT NULL REFERENCES blocos(id) ON DELETE CASCADE,
  mes         text NOT NULL,
  nome        text NOT NULL,
  automatica  boolean NOT NULL DEFAULT false,
  user_id     integer REFERENCES users(id) ON DELETE SET NULL,
  criada_em   timestamptz NOT NULL DEFAULT now(),
  n_sessoes   integer NOT NULL,
  n_doentes   integer NOT NULL,
  dados       jsonb NOT NULL
);
CREATE INDEX versoes_bloco_mes_idx ON versoes_escala (bloco_id, mes, criada_em DESC);
