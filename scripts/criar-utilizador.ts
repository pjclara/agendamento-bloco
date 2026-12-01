/**
 * Cria um utilizador e (opcionalmente) atribui-o a um bloco com um perfil.
 * Uso: npm run utilizador:criar -- email "Nome" palavra-passe [blocoId perfil]
 * Perfis: cirurgiao, secretariado, coordenacao, enfermagem, admin
 */
import bcrypt from 'bcryptjs';
import { db } from '../src/db';
import { blocoUtilizador, users } from '../src/db/schema';

async function main() {
  const [email, nome, palavra, blocoId, perfil] = process.argv.slice(2);

  if (!email || !nome || !palavra || palavra.length < 10) {
    console.error('Uso: criar-utilizador email "Nome" palavra-passe(>=10) [blocoId perfil]');
    process.exit(1);
  }

  const [u] = await db
    .insert(users)
    .values({ email: email.toLowerCase(), nome, passwordHash: await bcrypt.hash(palavra, 12) })
    .returning({ id: users.id });

  if (blocoId && perfil) {
    await db.insert(blocoUtilizador).values({ blocoId: Number(blocoId), userId: u.id, perfil });
  }

  console.log(`Utilizador criado (id ${u.id}).`);
  process.exit(0);
}

main();
