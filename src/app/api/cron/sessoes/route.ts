import { gerarSessoes } from '@/lib/dominio';

export const dynamic = 'force-dynamic';

/** Chamado pelo Vercel Cron (vercel.json). A Vercel envia CRON_SECRET em Authorization. */
export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET;

  if (!segredo || req.headers.get('authorization') !== `Bearer ${segredo}`) {
    return new Response('Não autorizado', { status: 401 });
  }

  const r = await gerarSessoes(8);

  return Response.json(r);
}
