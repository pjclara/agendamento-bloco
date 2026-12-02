-- Origens passam a ser editáveis (catálogo), com os valores que existiam fixos no código.
INSERT INTO opcoes_clinicas (tipo, nome) VALUES
  ('origem', 'SIGIC'), ('origem', 'MEDIS'), ('origem', 'Consulta externa'), ('origem', 'Urgência'), ('origem', 'Outra')
ON CONFLICT DO NOTHING;

-- Aproveita origens já usadas em propostas.
INSERT INTO opcoes_clinicas (tipo, nome)
  SELECT DISTINCT 'origem', btrim(origem) FROM propostas_cirurgicas WHERE btrim(origem) <> ''
ON CONFLICT DO NOTHING;
