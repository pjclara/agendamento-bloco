-- Confirmação da marcação com o doente: data e modo de contacto (telefone, email, mensagem).
ALTER TABLE agendamentos ADD COLUMN confirmado_em  date;
ALTER TABLE agendamentos ADD COLUMN confirmado_via text;
