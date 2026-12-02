-- Notas livres em cada proposta e, para as do SIGIC, a data limite.
ALTER TABLE propostas_cirurgicas ADD COLUMN notas       text;
ALTER TABLE propostas_cirurgicas ADD COLUMN data_limite date;
