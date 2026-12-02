-- A proposta já sabe o ajudante (o cirurgião já existia): poupa escolher a equipa ao agendar.
ALTER TABLE propostas_cirurgicas ADD COLUMN ajudante_id integer REFERENCES users(id) ON DELETE SET NULL;
