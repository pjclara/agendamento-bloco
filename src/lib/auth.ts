import bcrypt from 'bcryptjs';
import { and, eq } from 'drizzle-orm';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { users } from '@/db/schema';

const COOKIE = 'sessao';
// sessão longa (90 dias) para não pedir login de novo, sobretudo na app instalada no telemóvel
const DURACAO_S = 90 * 24 * 3600;

const chave = () => new TextEncoder().encode(process.env.AUTH_SECRET);

export type Utilizador = { id: number; nome: string; email: string; isAdmin: boolean };

export async function iniciarSessao(email: string, palavraPasse: string): Promise<boolean> {
  const [u] = await db.select().from(users).where(and(eq(users.email, email.trim().toLowerCase()), eq(users.ativo, true)));

  // Compara sempre, para não revelar se o email existe pelo tempo de resposta.
  const hash = u?.passwordHash ?? '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi'; // sem palavra-passe (profissional sem acesso) nunca entra
  const ok = await bcrypt.compare(palavraPasse, hash);

  if (!u || !ok) {
    return false;
  }

  const token = await new SignJWT({ uid: u.id })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_S}s`)
    .sign(chave());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DURACAO_S,
  });

  return true;
}

export async function terminarSessao(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function utilizadorAtual(): Promise<Utilizador | null> {
  const token = (await cookies()).get(COOKIE)?.value;

  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, chave());
    const [u] = await db
      .select({ id: users.id, nome: users.nome, email: users.email, isAdmin: users.isAdmin })
      .from(users)
      .where(and(eq(users.id, Number(payload.uid)), eq(users.ativo, true)));

    return u ? { ...u, email: u.email ?? '' } : null;
  } catch {
    return null;
  }
}

export async function exigeUtilizador(): Promise<Utilizador> {
  const u = await utilizadorAtual();

  if (!u) {
    redirect('/login');
  }

  return u;
}

/** Só o administrador de utilizadores passa. */
export async function exigeAdmin(): Promise<Utilizador> {
  const u = await exigeUtilizador();

  if (!u.isAdmin) {
    redirect('/lista');
  }

  return u;
}
