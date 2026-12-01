'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { exigeAdmin, exigeUtilizador, iniciarSessao, terminarSessao } from '@/lib/auth';
import * as dom from '@/lib/dominio';
import { ErroNegocio } from '@/lib/util';
import * as bl from '@/lib/blocos';
import * as op from '@/lib/opcoes';
import * as ut from '@/lib/utilizadores';

export type Resultado = { erro?: string; info?: string } | undefined;

const texto = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const inteiro = (f: FormData, k: string) => Number(f.get(k));
const inteiroOuNulo = (f: FormData, k: string) => (f.get(k) ? Number(f.get(k)) : null);

/** Executa uma operação e converte erros de negócio em mensagem para o ecrã. */
async function correr(op: (userId: number) => Promise<void>, caminhos: string[] = ['/mapa', '/lista']): Promise<Resultado> {
  const u = await exigeUtilizador();

  try {
    await op(u.id);
  } catch (e) {
    if (e instanceof ErroNegocio) {
      return { erro: e.message };
    }

    console.error(e);

    return { erro: 'Erro inesperado. Tente novamente.' };
  }

  caminhos.forEach((c) => revalidatePath(c));
}

/* ---------- Sessão ---------- */

export async function entrar(_: Resultado, f: FormData): Promise<Resultado> {
  const ok = await iniciarSessao(texto(f, 'email'), String(f.get('palavra_passe') ?? ''));

  if (!ok) {
    return { erro: 'Email ou palavra-passe incorretos.' };
  }

  redirect('/lista');
}

export async function sair() {
  await terminarSessao();
  redirect('/login');
}

/* ---------- Propostas ---------- */

export async function criarProposta(_: Resultado, f: FormData): Promise<Resultado> {
  const blocoId = inteiro(f, 'bloco_id');

  const r = await correr(
    (uid) =>
      dom.criarProposta(uid, {
        nome: texto(f, 'nome'),
        numeroProcesso: texto(f, 'numero_processo'),
        blocoId,
        origem: texto(f, 'origem'),
        patologias: f.getAll('patologia').map(String),
        intervencoes: f.getAll('intervencao').map(String),
        regime: texto(f, 'regime') === 'internado' ? 'internado' : 'ambulatorio',
        prioridadeId: inteiro(f, 'prioridade_id'),
        duracaoEstimadaMin: inteiroOuNulo(f, 'duracao_estimada_min'),
      }),
    ['/lista'],
  );

  if (r?.erro) {
    return r;
  }

  redirect(`/lista?bloco=${blocoId}`);
}

/* ---------- Marcações ---------- */

export async function marcar(sessaoId: number, propostaId: number, duracaoMin: number) {
  return correr((uid) => dom.marcar(uid, sessaoId, propostaId, duracaoMin));
}

export async function moverMarcacao(agendamentoId: number, sessaoId: number, duracaoMin: number) {
  return correr((uid) => dom.mover(uid, agendamentoId, sessaoId, duracaoMin));
}

export async function retirarMarcacao(agendamentoId: number) {
  return correr((uid) => dom.retirar(uid, agendamentoId));
}

export async function confirmarMarcacao(agendamentoId: number) {
  return correr((uid) => dom.confirmar(uid, agendamentoId));
}

export async function cancelarMarcacao(agendamentoId: number, motivo: string) {
  if (!motivo.trim()) {
    return { erro: 'Indique o motivo do cancelamento.' };
  }

  return correr((uid) => dom.cancelar(uid, agendamentoId, motivo.trim()));
}

export async function removerDaLista(propostaId: number, motivo: string) {
  return correr((uid) => dom.removerDaLista(uid, propostaId, motivo), ['/lista', '/mapa']);
}

export async function editarProposta(_: Resultado, f: FormData): Promise<Resultado> {
  return correr(
    (uid) =>
      dom.editarProposta(uid, inteiro(f, 'id'), {
        origem: texto(f, 'origem'),
        patologias: f.getAll('patologia').map(String),
        intervencoes: f.getAll('intervencao').map(String),
        regime: texto(f, 'regime') === 'internado' ? 'internado' : 'ambulatorio',
        prioridadeId: inteiro(f, 'prioridade_id'),
        duracaoEstimadaMin: inteiroOuNulo(f, 'duracao_estimada_min'),
      }),
    ['/lista', '/mapa'],
  );
}

/* ---------- Sessões e horários ---------- */

export async function criarSessaoAvulsa(_: Resultado, f: FormData): Promise<Resultado> {
  return correr((uid) =>
    dom.criarSessaoAvulsa(uid, {
      blocoId: inteiro(f, 'bloco_id'),
      data: texto(f, 'data'),
      inicio: texto(f, 'inicio'),
      fim: texto(f, 'fim'),
      cirurgiaoId: inteiro(f, 'cirurgiao_id'),
      ajudanteId: inteiroOuNulo(f, 'ajudante_id'),
      anestesistaId: inteiroOuNulo(f, 'anestesista_id'),
    }),
  );
}

export async function editarSessao(_: Resultado, f: FormData): Promise<Resultado> {
  return correr((uid) =>
    dom.editarSessao(uid, inteiro(f, 'id'), {
      data: texto(f, 'data'),
      inicio: texto(f, 'inicio'),
      fim: texto(f, 'fim'),
      cirurgiaoId: inteiro(f, 'cirurgiao_id'),
      ajudanteId: inteiroOuNulo(f, 'ajudante_id'),
      anestesistaId: inteiroOuNulo(f, 'anestesista_id'),
    }),
  );
}

export async function apagarSessao(id: number) {
  return correr((uid) => dom.apagarSessao(uid, id));
}

export async function estadoSessao(sessaoId: number, estado: 'aberta' | 'libertada' | 'fechada') {
  return correr((uid) => dom.alterarEstadoSessao(uid, sessaoId, estado));
}

export async function criarHorario(_: Resultado, f: FormData): Promise<Resultado> {
  return correr(
    (uid) =>
      dom.criarHorario(uid, {
        blocoId: inteiro(f, 'bloco_id'),
        diaSemana: inteiro(f, 'dia_semana'),
        inicio: texto(f, 'inicio'),
        fim: texto(f, 'fim'),
        cirurgiaoId: inteiro(f, 'cirurgiao_id'),
        ajudanteId: inteiroOuNulo(f, 'ajudante_id'),
        anestesistaId: inteiroOuNulo(f, 'anestesista_id'),
      }),
    ['/horarios'],
  );
}

export async function ativarHorario(id: number, ativo: boolean) {
  return correr((uid) => dom.ativarHorario(uid, id, ativo), ['/horarios']);
}

export async function removerHorario(id: number) {
  return correr((uid) => dom.removerHorario(uid, id), ['/horarios']);
}

export async function gerarSessoes(blocoId: number, inicio: string, semanas: number) {
  let info = '';

  const r = await correr(async (uid) => {
    const { criadas, ignoradas } = await dom.gerarSessoesDoBloco(uid, blocoId, inicio, semanas);

    info =
      (criadas === 0 ? 'Não foram criadas sessões novas (já existiam ou não há horários ativos).' : `${criadas} ${criadas === 1 ? 'sessão criada' : 'sessões criadas'}.`) +
      (ignoradas.length ? ` ${ignoradas.length} ignorada(s) por conflito de equipa: ${ignoradas.join('; ')}.` : '');
  }, ['/horarios', '/mapa']);

  return r ?? { info };
}

/* ---------- Avisos ---------- */

export async function avisoLido(id: number) {
  return correr((uid) => dom.marcarAvisoLido(uid, id), ['/lista', '/mapa', '/horarios']);
}

/* ---------- A minha conta ---------- */

export async function atualizarConta(_: Resultado, f: FormData): Promise<Resultado> {
  const r = await correr((uid) => ut.atualizarConta(uid, { nome: texto(f, 'nome'), email: texto(f, 'email') }), ['/conta']);

  return r ?? { info: 'Dados guardados.' };
}

export async function mudarPalavra(_: Resultado, f: FormData): Promise<Resultado> {
  const r = await correr(
    (uid) => ut.mudarPalavra(uid, String(f.get('atual') ?? ''), String(f.get('nova') ?? ''), String(f.get('confirmacao') ?? '')),
    ['/conta'],
  );

  return r ?? { info: 'Palavra-passe alterada.' };
}

/* ---------- Utilizadores (só administrador) ---------- */

async function comoAdmin(op: (adminId: number) => Promise<void>): Promise<Resultado> {
  const a = await exigeAdmin();

  try {
    await op(a.id);
  } catch (e) {
    if (e instanceof ErroNegocio) {
      return { erro: e.message };
    }

    console.error(e);

    return { erro: 'Erro inesperado. Tente novamente.' };
  }

  revalidatePath('/utilizadores');
  revalidatePath('/blocos');
  revalidatePath('/opcoes');
  revalidatePath('/propostas/nova');
}

export async function criarUtilizador(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin(async () => {
    const id = await ut.criarUtilizador({ nome: texto(f, 'nome'), email: texto(f, 'email'), palavra: String(f.get('palavra') ?? '') });
    const blocoId = inteiroOuNulo(f, 'bloco_id');
    const perfil = texto(f, 'perfil');

    if (blocoId && perfil) {
      await ut.atribuirAcesso(0, id, blocoId, perfil);
    }
  });
}

export async function editarUtilizador(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin((adminId) =>
    ut.editarUtilizador(adminId, {
      id: inteiro(f, 'id'),
      nome: texto(f, 'nome'),
      email: texto(f, 'email'),
      ativo: f.get('ativo') === 'on',
      palavra: String(f.get('palavra') ?? ''),
    }),
  );
}

export async function atribuirAcesso(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin((adminId) => ut.atribuirAcesso(adminId, inteiro(f, 'user_id'), inteiro(f, 'bloco_id'), texto(f, 'perfil')));
}

export async function removerAcesso(userId: number, blocoId: number) {
  return comoAdmin((adminId) => ut.removerAcesso(adminId, userId, blocoId));
}

export async function criarBloco(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin(() => bl.criarBloco({ nome: texto(f, 'nome'), instituicao: texto(f, 'instituicao') }));
}

export async function editarBloco(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin(() => bl.editarBloco({ id: inteiro(f, 'id'), nome: texto(f, 'nome'), instituicao: texto(f, 'instituicao') }));
}

export async function criarOpcao(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin(() => op.criarOpcao(op.validarTipo(texto(f, 'tipo')), texto(f, 'nome')));
}

export async function renomearOpcao(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin(() => op.renomearOpcao(inteiro(f, 'id'), texto(f, 'nome')));
}

export async function apagarOpcao(id: number) {
  return comoAdmin(() => op.apagarOpcao(id));
}

export async function apagarBloco(id: number) {
  return comoAdmin(() => bl.apagarBloco(id));
}
