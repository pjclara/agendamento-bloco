# Agendamento dos blocos (Next.js + Neon + Vercel)

Módulo de coordenação do percurso cirúrgico: consulta → proposta → agendamento no bloco (Sanfil Leiria e Coimbra, independentes).

## Pôr a funcionar

1. **Neon**: criar projeto na região **EU (Frankfurt)**. Copiar a connection string *pooled* (host com `-pooler`).
2. `cp .env.example .env.local` e preencher `DATABASE_URL`, `AUTH_SECRET` (`openssl rand -base64 32`), `CRON_SECRET` (idem).
3. `npm install`
4. Aplicar o esquema: executar `db/0000_init.sql` no SQL Editor do Neon.
5. `npm run db:seed` (blocos e prioridades).
6. Criar utilizadores: `npm run utilizador:criar -- email "Nome" "palavra-passe-longa" 1 coordenacao`
   (perfis: cirurgiao, secretariado, coordenacao, enfermagem, admin). Para dar acesso ao segundo bloco, insira uma linha em `bloco_utilizador` no SQL Editor.
7. `npm run dev`

## Vercel

- Importar o repositório, definir as 3 variáveis de ambiente.
- `vercel.json` agenda a geração semanal de sessões (segunda 05:00 UTC) em `/api/cron/sessoes`.

## RGPD (importante)

Guarda nome e n.º de processo. Antes de usar com doentes reais: aprovação do encarregado de proteção de dados da instituição, acordo com a Vercel/Neon (DPA), região UE, acessos mínimos e palavras-passe fortes. Recomenda-se ainda limitar tentativas de login e MFA.

## Nota

Código escrito sem ser executado (sem rede no ambiente de criação): corra `npx tsc --noEmit` e teste os fluxos antes de usar.
