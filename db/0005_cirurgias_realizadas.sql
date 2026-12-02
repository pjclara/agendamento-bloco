-- Confirmação de que o doente foi operado: equipa e intervenção realmente feitas.
ALTER TABLE agendamentos ADD COLUMN realizada_em          timestamptz;
ALTER TABLE agendamentos ADD COLUMN realizada_por         integer REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE agendamentos ADD COLUMN intervencao_realizada text;
ALTER TABLE agendamentos ADD COLUMN cirurgiao_real_id     integer REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE agendamentos ADD COLUMN ajudante_real_id      integer REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE agendamentos ADD COLUMN anestesista_real_id   integer REFERENCES users(id) ON DELETE SET NULL;
