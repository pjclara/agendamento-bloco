/** Marca um utilizador existente como administrador de utilizadores. Uso: npm run utilizador:admin -- email */
import { eq } from 'drizzle-orm';
import { db } from '../src/db';
import { users } from '../src/db/schema';

async function main() {
  const email = process.argv[2]?.toLowerCase();

  if (!email) {
    console.error('Uso: promover-admin email');
    process.exit(1);
  }

  const r = await db.update(users).set({ isAdmin: true }).where(eq(users.email, email)).returning({ id: users.id });
  console.log(r.length ? `Utilizador ${r[0].id} é agora administrador.` : 'Utilizador não encontrado.');
  process.exit(0);
}

main();
