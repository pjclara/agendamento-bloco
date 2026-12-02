import { db } from './index';
import { blocos, opcoesClinicas, prioridades } from './schema';

async function main() {
  // Só cria os blocos se ainda não houver nenhum (a tabela não tem chave única no nome).
  if ((await db.select({ id: blocos.id }).from(blocos).limit(1)).length === 0) {
    await db.insert(blocos).values([
      { nome: 'Bloco Sanfil', instituicao: 'Hospital São Francisco, Leiria' },
      { nome: 'Bloco Coimbra', instituicao: 'ULS Coimbra' },
    ]);
  }

  // Níveis simples e editáveis; sem prazos legais (TMRG) nesta fase.
  await db
    .insert(prioridades)
    .values([
      { codigo: 'urgente', nome: 'Urgente', ordem: 1 },
      { codigo: 'prioritario', nome: 'Prioritário', ordem: 2 },
      { codigo: 'normal', nome: 'Normal', ordem: 3 },
    ])
    .onConflictDoNothing();

  await db
    .insert(opcoesClinicas)
    .values(['SIGIC', 'MEDIS', 'Consulta externa', 'Urgência', 'Outra'].map((nome) => ({ tipo: 'origem', nome })))
    .onConflictDoNothing();

  console.log('Seed concluído.');
  process.exit(0);
}

main();
