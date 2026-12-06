-- O regime (ambulatório/internado) deixa de ser usado; a coluna mantém-se, sem ser obrigatória, para não perder dados.
ALTER TABLE propostas_cirurgicas ALTER COLUMN regime DROP NOT NULL;
