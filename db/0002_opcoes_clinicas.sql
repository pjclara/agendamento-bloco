-- Catálogo de patologias e intervenções (multisselecção com possibilidade de acrescentar).
CREATE TABLE opcoes_clinicas (
  id   serial PRIMARY KEY,
  tipo text NOT NULL,   -- patologia, intervencao
  nome text NOT NULL,
  UNIQUE (tipo, nome)
);

-- Aproveita o que já foi escrito nas propostas existentes.
INSERT INTO opcoes_clinicas (tipo, nome)
  SELECT DISTINCT 'patologia', btrim(patologia) FROM propostas_cirurgicas WHERE btrim(patologia) <> ''
  ON CONFLICT DO NOTHING;
INSERT INTO opcoes_clinicas (tipo, nome)
  SELECT DISTINCT 'intervencao', btrim(intervencao) FROM propostas_cirurgicas WHERE btrim(intervencao) <> ''
  ON CONFLICT DO NOTHING;
