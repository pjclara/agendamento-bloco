import { jwtVerify } from 'jose';
import { NextResponse, type NextRequest } from 'next/server';

/** Só deixa passar pedidos com sessão válida; o cron tem o seu próprio segredo. */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === '/login' || pathname.startsWith('/api/cron')) {
    return NextResponse.next();
  }

  const token = req.cookies.get('sessao')?.value;

  if (token) {
    try {
      await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET));

      return NextResponse.next();
    } catch {
      // cai para o redirecionamento
    }
  }

  return NextResponse.redirect(new URL('/login', req.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon-192.png|icon-512.png|apple-touch-icon.png).*)'],
};
