import { SignJWT, jwtVerify } from 'jose';
import { NextResponse, type NextRequest } from 'next/server';

const DURACAO_S = 15 * 60;
const DURACAO_MOVEL_S = 90 * 24 * 3600; // igual a lib/auth.ts (não importado para não arrastar a BD para o proxy)

/** Só deixa passar pedidos com sessão válida; o cron tem o seu próprio segredo. */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === '/login' || pathname.startsWith('/api/cron')) {
    return NextResponse.next();
  }

  const token = req.cookies.get('sessao')?.value;

  if (token) {
    try {
      const chave = new TextEncoder().encode(process.env.AUTH_SECRET);
      const { payload } = await jwtVerify(token, chave);

      // renova a sessão a cada pedido: expira só após 15 min sem atividade
      const movel = payload.m === true;
      const duracao = movel ? DURACAO_MOVEL_S : DURACAO_S;
      const novo = await new SignJWT({ uid: payload.uid, m: movel })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(`${duracao}s`)
        .sign(chave);
      const res = NextResponse.next();

      res.cookies.set('sessao', novo, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        ...(movel ? { maxAge: DURACAO_MOVEL_S } : {}),
      });

      return res;
    } catch {
      // cai para o redirecionamento
    }
  }

  return NextResponse.redirect(new URL('/login', req.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon-192.png|icon-512.png|apple-touch-icon.png).*)'],
};
