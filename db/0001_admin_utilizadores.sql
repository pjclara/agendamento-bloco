-- Administrador de utilizadores: só gere contas, perfis e blocos (não vê dados clínicos).
ALTER TABLE users ADD COLUMN is_admin boolean NOT NULL DEFAULT false;
