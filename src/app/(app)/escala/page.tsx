import PermissaoNegada from '@/components/PermissaoNegada';
import EscalaVersoes from '@/components/EscalaVersoes';
import { contexto } from '@/lib/contexto';
import { listarRegisto } from '@/lib/registo';
import { hoje } from '@/lib/util';
import { dataDaVersao, listarVersoes } from '@/lib/versoes';

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

export default async function Escala({ searchParams }: { searchParams: Promise<{ bloco?: string; mes?: string; desde?: string; ver?: string }> }) {
  const sp = await searchParams;
  const { bloco } = await contexto(sp.bloco);

  if (!bloco) {
    return null;
  }

  if (!['coordenacao', 'admin'].includes(bloco.perfil)) {
    return <PermissaoNegada descricao="Só a coordenação gere as versões da escala." />;
  }

  const mes = sp.mes && MES.test(sp.mes) ? sp.mes : hoje().slice(0, 7);
  const limite = Math.min(Math.max(Number(sp.ver) || 50, 50), 1000);
  const desdeId = Number(sp.desde) || null;
  const desde = desdeId ? await dataDaVersao(desdeId) : undefined;

  const [versoes, registo] = await Promise.all([listarVersoes(bloco.id, mes), listarRegisto(bloco.id, mes, limite, desde)]);

  return <EscalaVersoes blocoId={bloco.id} blocoNome={bloco.nome} mes={mes} versoes={versoes} registo={registo.linhas} totalRegisto={registo.total} limite={limite} desdeId={desde ? desdeId : null} />;
}
