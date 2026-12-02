import bcrypt from 'bcryptjs';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { blocos, blocoUtilizador, users } from '@/db/schema';
import { ErroNegocio } from './util';

/** Perfis atribuíveis num bloco ("admin" de bloco fica de fora: não se atribui por aqui). */
export const PERFIS = ['cirurgiao', 'secretariado', 'coordenacao', 'enfermagem', 'anestesista'] as const;
export type PerfilAtribuivel = (typeof PERFIS)[number];

export type UtilizadorLinha = {
  id: number;
  nome: string;
  /** vazio = profissional sem acesso à app */
  email: string | null;
  /** pode entrar na app (tem email e palavra-passe) */
  comAcesso: boolean;
  ativo: boolean;
  isAdmin: boolean;
  acessos: { blocoId: number; bloco: string; perfil: string }[];
};

export async function listarUtilizadores(): Promise<UtilizadorLinha[]> {
  const [us, acessos] = await Promise.all([
    db.select().from(users).orderBy(asc(users.nome)),
    db
      .select({ userId: blocoUtilizador.userId, blocoId: blocos.id, bloco: blocos.nome, perfil: blocoUtilizador.perfil })
      .from(blocoUtilizador)
      .innerJoin(blocos, eq(blocos.id, blocoUtilizador.blocoId))
      .orderBy(asc(blocos.nome)),
  ]);

  return us.map((u) => ({
    id: u.id,
    nome: u.nome,
    email: u.email,
    comAcesso: !!u.email && !!u.passwordHash,
    ativo: u.ativo,
    isAdmin: u.isAdmin,
    acessos: acessos.filter((a) => a.userId === u.id).map(({ blocoId, bloco, perfil }) => ({ blocoId, bloco, perfil })),
  }));
}

export const listarBlocos = () => db.select({ id: blocos.id, nome: blocos.nome }).from(blocos).orderBy(asc(blocos.nome));

const EMAIL = /^\S+@\S+\.\S+$/;

function validarNome(nome: string) {
  if (!nome.trim()) {
    throw new ErroNegocio('Indique o nome.');
  }
}

function validarEmail(email: string) {
  if (!EMAIL.test(email)) {
    throw new ErroNegocio('Indique um email válido.');
  }
}

function validarPalavra(palavra: string) {
  if (palavra.length < 10) {
    throw new ErroNegocio('A palavra-passe deve ter pelo menos 10 caracteres.');
  }
}

async function exigeEmailLivre(email: string, excepto?: number) {
  const [existe] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));

  if (existe && existe.id !== excepto) {
    throw new ErroNegocio('Já existe um utilizador com esse email.');
  }
}

/**
 * Cria um utilizador. Sem email (e sem palavra-passe) cria um profissional que não entra na app,
 * por exemplo o anestesista, que só serve para ser escolhido nas sessões.
 */
export async function criarUtilizador(d: { nome: string; email?: string; palavra?: string }): Promise<number> {
  validarNome(d.nome);
  const email = (d.email ?? '').trim().toLowerCase();

  if (!email) {
    const [u] = await db.insert(users).values({ nome: d.nome.trim(), email: null, passwordHash: null }).returning({ id: users.id });

    return u.id;
  }

  validarEmail(email);
  validarPalavra(d.palavra ?? '');
  await exigeEmailLivre(email);

  const [u] = await db
    .insert(users)
    .values({ nome: d.nome.trim(), email, passwordHash: await bcrypt.hash(d.palavra ?? '', 12) })
    .returning({ id: users.id });

  return u.id;
}

/**
 * Edita dados e estado. O próprio administrador não se pode desativar (evita ficar sem acesso).
 * Dar email a um profissional sem acesso exige uma palavra-passe; um utilizador com acesso mantém o email.
 */
export async function editarUtilizador(
  adminId: number,
  d: { id: number; nome: string; email?: string; ativo: boolean; palavra?: string },
) {
  validarNome(d.nome);
  const email = (d.email ?? '').trim().toLowerCase();

  if (d.id === adminId && !d.ativo) {
    throw new ErroNegocio('Não pode desativar a sua própria conta.');
  }

  const [atual] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, d.id));

  if (!atual) {
    throw new ErroNegocio('Utilizador não encontrado.');
  }

  if (!email) {
    if (atual.hash) {
      throw new ErroNegocio('Este utilizador tem acesso à app: o email é obrigatório.');
    }

    await db.update(users).set({ nome: d.nome.trim(), email: null, ativo: d.ativo }).where(eq(users.id, d.id));

    return;
  }

  validarEmail(email);
  await exigeEmailLivre(email, d.id);

  if (d.palavra) {
    validarPalavra(d.palavra);
  } else if (!atual.hash) {
    throw new ErroNegocio('Para dar acesso à app indique também uma palavra-passe.');
  }

  await db
    .update(users)
    .set({
      nome: d.nome.trim(),
      email,
      ativo: d.ativo,
      ...(d.palavra ? { passwordHash: await bcrypt.hash(d.palavra, 12) } : {}),
    })
    .where(eq(users.id, d.id));
}

/** Define (ou altera) o perfil de um utilizador num bloco. Não permite alterar os próprios acessos. */
export async function atribuirAcesso(adminId: number, userId: number, blocoId: number, perfil: string) {
  if (userId === adminId) {
    throw new ErroNegocio('Não pode alterar os seus próprios acessos.');
  }

  if (!(PERFIS as readonly string[]).includes(perfil)) {
    throw new ErroNegocio('Perfil inválido.');
  }

  const [b] = await db.select({ id: blocos.id }).from(blocos).where(eq(blocos.id, blocoId));

  if (!b) {
    throw new ErroNegocio('Bloco inexistente.');
  }

  await db
    .insert(blocoUtilizador)
    .values({ userId, blocoId, perfil })
    .onConflictDoUpdate({ target: [blocoUtilizador.blocoId, blocoUtilizador.userId], set: { perfil } });
}

export async function removerAcesso(adminId: number, userId: number, blocoId: number) {
  if (userId === adminId) {
    throw new ErroNegocio('Não pode alterar os seus próprios acessos.');
  }

  await db.delete(blocoUtilizador).where(and(eq(blocoUtilizador.userId, userId), eq(blocoUtilizador.blocoId, blocoId)));
}

/** O próprio utilizador altera o nome e o email. */
export async function atualizarConta(userId: number, d: { nome: string; email: string }) {
  const email = d.email.trim().toLowerCase();
  validarNome(d.nome);
  validarEmail(email);
  await exigeEmailLivre(email, userId);

  await db.update(users).set({ nome: d.nome.trim(), email }).where(eq(users.id, userId));
}

/** O próprio utilizador muda a palavra-passe (exige a atual). */
export async function mudarPalavra(userId: number, atual: string, nova: string, confirmacao: string) {
  if (nova !== confirmacao) {
    throw new ErroNegocio('A confirmação não coincide com a nova palavra-passe.');
  }

  validarPalavra(nova);

  const [u] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, userId));

  if (!u?.hash || !(await bcrypt.compare(atual, u.hash))) {
    throw new ErroNegocio('A palavra-passe atual está incorreta.');
  }

  await db.update(users).set({ passwordHash: await bcrypt.hash(nova, 12) }).where(eq(users.id, userId));
}
