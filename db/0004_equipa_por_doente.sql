-- Profissionais sem acesso à app (ex.: anestesista): email e palavra-passe passam a ser opcionais.
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

-- Cirurgião e ajudante podem ser diferentes para cada doente marcado (nulo = os da sessão).
ALTER TABLE agendamentos ADD COLUMN cirurgiao_id integer REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE agendamentos ADD COLUMN ajudante_id  integer REFERENCES users(id) ON DELETE SET NULL;
