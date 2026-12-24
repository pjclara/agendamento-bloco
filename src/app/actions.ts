'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { exigeAdmin, exigeUtilizador, iniciarSessao, terminarSessao } from '@/lib/auth';
import { blocosDoUtilizador } from '@/lib/acesso';
import { dadosMapa, type SessaoMapa } from '@/lib/consultas';
import * as dom from '@/lib/dominio';
import * as vs from '@/lib/versoes';
import { ErroDoenteExistente, ErroNegocio, type DoenteExistente } from '@/lib/util';
import * as bl from '@/lib/blocos';
import * as op from '@/lib/opcoes';
import * as ut from '@/lib/utilizadores';

export type Resultado = { erro?: string; info?: string; id?: number; doenteExistente?: DoenteExistente } | undefined;

const texto = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const inteiro = (f: FormData, k: string) => Number(f.get(k));
const inteiroOuNulo = (f: FormData, k: string) => (f.get(k) ? Number(f.get(k)) : null);

/** Se correu bem, devolve a mensagem de sucesso (mostrada num toast). */
const sucesso = (r: Resultado, info: string): Resultado => r ?? { info };

/** Executa uma operação e converte erros de negócio em mensagem para o ecrã. */
async function correr(op: (userId: number) => Promise<void>, caminhos: string[] = ['/mapa', '/lista']): Promise<Resultado> {
  const u = await exigeUtilizador();

  try {
    await op(u.id);
  } catch (e) {
    if (e instanceof ErroDoenteExistente) {
      return { erro: e.message, doenteExistente: e.doente };
    }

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

  let propostaId = 0;

  const r = await correr(
    async (uid) => {
      propostaId = await dom.criarProposta(uid, {
        nome: texto(f, 'nome'),
        numeroProcesso: texto(f, 'numero_processo'),
        blocoId,
        origem: texto(f, 'origem'),
        patologias: f.getAll('patologia').map(String),
        intervencoes: f.getAll('intervencao').map(String),
        prioridadeId: inteiro(f, 'prioridade_id'),
        duracaoEstimadaMin: inteiroOuNulo(f, 'duracao_estimada_min'),
        notas: texto(f, 'notas'),
        dataLimite: texto(f, 'data_limite') || null,
        cirurgiaoId: inteiro(f, 'cirurgiao_id'),
        ajudanteId: inteiroOuNulo(f, 'ajudante_id'),
        sessaoId: inteiroOuNulo(f, 'sessao_id'),
        doenteConfirmadoId: inteiroOuNulo(f, 'doente_confirmado_id'),
      });
    },
    ['/lista', '/mapa'],
  );

  if (r?.erro) {
    return r;
  }

  // Em janela (modal) fica na mesma página; o cliente escolhe o doente e fecha a janela.
  if (f.get('modal')) {
    return { info: f.get('sessao_id') ? 'Proposta registada e já agendada.' : 'Proposta registada.', id: propostaId };
  }

  // Vindo das sessões: volta lá, com o doente já escolhido para marcar.
  redirect(f.get('agendar') ? `/mapa?bloco=${blocoId}&proposta=${propostaId}` : `/lista?bloco=${blocoId}`);
}

/* ---------- Marcações ---------- */

async function marcar_(sessaoId: number, propostaId: number, duracaoMin: number, cirurgiaoId: number | null = null, ajudanteId: number | null = null) {
  return correr((uid) => dom.marcar(uid, sessaoId, propostaId, duracaoMin, { cirurgiaoId, ajudanteId }));
}

async function moverMarcacao_(agendamentoId: number, sessaoId: number, duracaoMin: number) {
  return correr((uid) => dom.mover(uid, agendamentoId, sessaoId, duracaoMin));
}

async function alterarEquipaMarcacao_(_: Resultado, f: FormData): Promise<Resultado> {
  return correr((uid) => dom.alterarEquipaMarcacao(uid, inteiro(f, 'id'), { cirurgiaoId: inteiroOuNulo(f, 'cirurgiao_id'), ajudanteId: inteiroOuNulo(f, 'ajudante_id') }));
}

async function desconfirmarMarcacao_(agendamentoId: number) {
  return correr((uid) => dom.desconfirmar(uid, agendamentoId));
}

async function registarCirurgia_(_: Resultado, f: FormData): Promise<Resultado> {
  return correr((uid) =>
    dom.registarCirurgia(uid, inteiro(f, 'id'), {
      intervencoes: f.getAll('intervencao').map(String),
      cirurgiaoId: inteiro(f, 'cirurgiao_id'),
      ajudanteId: inteiroOuNulo(f, 'ajudante_id'),
      anestesistaId: inteiroOuNulo(f, 'anestesista_id'),
    }),
  ['/mapa', '/lista', '/operados']);
}

async function editarCirurgia_(_: Resultado, f: FormData): Promise<Resultado> {
  return correr(
    (uid) =>
      dom.editarCirurgia(uid, inteiro(f, 'id'), {
        doente: { nome: texto(f, 'nome'), numeroProcesso: texto(f, 'numero_processo') },
        patologias: f.getAll('patologia').map(String),
        intervencoes: f.getAll('intervencao').map(String),
        cirurgiaoId: inteiro(f, 'cirurgiao_id'),
        ajudanteId: inteiroOuNulo(f, 'ajudante_id'),
        anestesistaId: inteiroOuNulo(f, 'anestesista_id'),
      }),
    ['/mapa', '/mapa/mensal', '/lista', '/operados'],
  );
}

async function desfazerCirurgia_(agendamentoId: number) {
  return correr((uid) => dom.desfazerCirurgia(uid, agendamentoId), ['/mapa', '/lista', '/operados']);
}

async function reordenarSessao_(sessaoId: number, ids: number[]) {
  return correr((uid) => dom.reordenarSessao(uid, sessaoId, ids), ['/mapa']);
}

async function guardarVersao_(_: Resultado, f: FormData): Promise<Resultado> {
  return correr((uid) => vs.guardarVersao(uid, inteiro(f, 'bloco_id'), texto(f, 'mes'), texto(f, 'nome')), ['/escala']);
}

async function restaurarVersao_(versaoId: number) {
  return correr((uid) => vs.restaurarVersao(uid, versaoId), ['/escala', '/mapa', '/mapa/mensal', '/lista', '/operados']);
}

async function apagarVersao_(versaoId: number) {
  return correr((uid) => vs.apagarVersao(uid, versaoId), ['/escala']);
}

async function reporMarcacao_(agendamentoId: number) {
  return correr((uid) => dom.reporMarcacao(uid, agendamentoId));
}

async function retirarMarcacao_(agendamentoId: number) {
  return correr((uid) => dom.retirar(uid, agendamentoId));
}

async function confirmarMarcacao_(_: Resultado, f: FormData): Promise<Resultado> {
  return correr((uid) => dom.confirmar(uid, inteiro(f, 'id'), texto(f, 'data'), texto(f, 'via')), ['/mapa', '/mapa/mensal', '/lista']);
}

async function guardarNotas_(agendamentoId: number, notas: string) {
  return correr((uid) => dom.guardarNotas(uid, agendamentoId, notas), ['/mapa', '/mapa/mensal', '/lista']);
}

async function cancelarMarcacao_(agendamentoId: number, motivo: string, voltarLista = true) {
  if (!motivo.trim()) {
    return { erro: 'Indique o motivo do cancelamento.' };
  }

  return correr((uid) => dom.cancelar(uid, agendamentoId, motivo.trim(), voltarLista), ['/mapa', '/mapa/mensal', '/lista']);
}

async function removerDaLista_(propostaId: number, motivo: string) {
  return correr((uid) => dom.removerDaLista(uid, propostaId, motivo), ['/lista', '/mapa']);
}

async function editarProposta_(_: Resultado, f: FormData): Promise<Resultado> {
  return correr(
    (uid) =>
      dom.editarProposta(uid, inteiro(f, 'id'), {
        doente: { nome: texto(f, 'nome'), numeroProcesso: texto(f, 'numero_processo') },
        origem: texto(f, 'origem'),
        patologias: f.getAll('patologia').map(String),
        intervencoes: f.getAll('intervencao').map(String),
        prioridadeId: inteiro(f, 'prioridade_id'),
        duracaoEstimadaMin: inteiroOuNulo(f, 'duracao_estimada_min'),
        notas: texto(f, 'notas'),
        dataLimite: texto(f, 'data_limite') || null,
        cirurgiaoId: inteiro(f, 'cirurgiao_id'),
        ajudanteId: inteiroOuNulo(f, 'ajudante_id'),
      }),
    ['/lista', '/mapa', '/mapa/mensal', '/operados'],
  );
}

/* ---------- Sessões e horários ---------- */

async function criarSessaoAvulsa_(_: Resultado, f: FormData): Promise<Resultado> {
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

async function editarSessao_(_: Resultado, f: FormData): Promise<Resultado> {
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

async function apagarSessao_(id: number) {
  return correr((uid) => dom.apagarSessao(uid, id));
}

async function estadoSessao_(sessaoId: number, estado: 'aberta' | 'libertada' | 'fechada') {
  return correr((uid) => dom.alterarEstadoSessao(uid, sessaoId, estado));
}

async function criarHorario_(_: Resultado, f: FormData): Promise<Resultado> {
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

async function ativarHorario_(id: number, ativo: boolean) {
  return correr((uid) => dom.ativarHorario(uid, id, ativo), ['/horarios']);
}

async function removerHorario_(id: number) {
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

async function criarUtilizador_(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin(async () => {
    const id = await ut.criarUtilizador({ nome: texto(f, 'nome'), email: texto(f, 'email'), palavra: String(f.get('palavra') ?? '') });
    const blocoId = inteiroOuNulo(f, 'bloco_id');
    const perfil = texto(f, 'perfil');

    if (blocoId && perfil) {
      await ut.atribuirAcesso(0, id, blocoId, perfil);
    }
  });
}

async function editarUtilizador_(_: Resultado, f: FormData): Promise<Resultado> {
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

async function atribuirAcesso_(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin((adminId) => ut.atribuirAcesso(adminId, inteiro(f, 'user_id'), inteiro(f, 'bloco_id'), texto(f, 'perfil')));
}

async function removerAcesso_(userId: number, blocoId: number) {
  return comoAdmin((adminId) => ut.removerAcesso(adminId, userId, blocoId));
}

async function criarBloco_(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin(() => bl.criarBloco({ nome: texto(f, 'nome'), instituicao: texto(f, 'instituicao') }));
}

async function editarBloco_(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin(() => bl.editarBloco({ id: inteiro(f, 'id'), nome: texto(f, 'nome'), instituicao: texto(f, 'instituicao') }));
}

async function criarOpcao_(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin(() => op.criarOpcao(op.validarTipo(texto(f, 'tipo')), texto(f, 'nome')));
}

async function renomearOpcao_(_: Resultado, f: FormData): Promise<Resultado> {
  return comoAdmin(() => op.renomearOpcao(inteiro(f, 'id'), texto(f, 'nome')));
}

async function apagarOpcao_(id: number) {
  return comoAdmin(() => op.apagarOpcao(id));
}

async function apagarBloco_(id: number) {
  return comoAdmin(() => bl.apagarBloco(id));
}

export async function marcar(...a: Parameters<typeof marcar_>) {
  return sucesso(await marcar_(...a), 'Doente marcado.');
}

export async function moverMarcacao(...a: Parameters<typeof moverMarcacao_>) {
  return sucesso(await moverMarcacao_(...a), 'Marcação movida.');
}

export async function retirarMarcacao(...a: Parameters<typeof retirarMarcacao_>) {
  return sucesso(await retirarMarcacao_(...a), 'Marcação retirada.');
}

export async function confirmarMarcacao(...a: Parameters<typeof confirmarMarcacao_>) {
  return sucesso(await confirmarMarcacao_(...a), 'Marcação confirmada.');
}

export async function guardarNotas(...a: Parameters<typeof guardarNotas_>) {
  return sucesso(await guardarNotas_(...a), 'Notas guardadas.');
}

export async function cancelarMarcacao(...a: Parameters<typeof cancelarMarcacao_>) {
  return sucesso(await cancelarMarcacao_(...a), 'Marcação cancelada.');
}

export async function removerDaLista(...a: Parameters<typeof removerDaLista_>) {
  return sucesso(await removerDaLista_(...a), 'Doente retirado da lista.');
}

export async function editarProposta(...a: Parameters<typeof editarProposta_>) {
  return sucesso(await editarProposta_(...a), 'Proposta guardada.');
}

export async function criarSessaoAvulsa(...a: Parameters<typeof criarSessaoAvulsa_>) {
  return sucesso(await criarSessaoAvulsa_(...a), 'Sessão criada.');
}

export async function editarSessao(...a: Parameters<typeof editarSessao_>) {
  return sucesso(await editarSessao_(...a), 'Sessão guardada.');
}

export async function apagarSessao(...a: Parameters<typeof apagarSessao_>) {
  return sucesso(await apagarSessao_(...a), 'Sessão apagada.');
}

export async function estadoSessao(...a: Parameters<typeof estadoSessao_>) {
  return sucesso(await estadoSessao_(...a), 'Estado da sessão alterado.');
}

export async function criarHorario(...a: Parameters<typeof criarHorario_>) {
  return sucesso(await criarHorario_(...a), 'Horário criado.');
}

export async function ativarHorario(...a: Parameters<typeof ativarHorario_>) {
  return sucesso(await ativarHorario_(...a), 'Horário atualizado.');
}

export async function removerHorario(...a: Parameters<typeof removerHorario_>) {
  return sucesso(await removerHorario_(...a), 'Horário apagado.');
}

export async function criarUtilizador(...a: Parameters<typeof criarUtilizador_>) {
  return sucesso(await criarUtilizador_(...a), 'Utilizador criado.');
}

export async function editarUtilizador(...a: Parameters<typeof editarUtilizador_>) {
  return sucesso(await editarUtilizador_(...a), 'Utilizador guardado.');
}

export async function atribuirAcesso(...a: Parameters<typeof atribuirAcesso_>) {
  return sucesso(await atribuirAcesso_(...a), 'Acesso guardado.');
}

export async function removerAcesso(...a: Parameters<typeof removerAcesso_>) {
  return sucesso(await removerAcesso_(...a), 'Acesso removido.');
}

export async function criarBloco(...a: Parameters<typeof criarBloco_>) {
  return sucesso(await criarBloco_(...a), 'Bloco criado.');
}

export async function editarBloco(...a: Parameters<typeof editarBloco_>) {
  return sucesso(await editarBloco_(...a), 'Bloco guardado.');
}

export async function criarOpcao(...a: Parameters<typeof criarOpcao_>) {
  return sucesso(await criarOpcao_(...a), 'Opção criada.');
}

export async function renomearOpcao(...a: Parameters<typeof renomearOpcao_>) {
  return sucesso(await renomearOpcao_(...a), 'Opção guardada.');
}

export async function apagarOpcao(...a: Parameters<typeof apagarOpcao_>) {
  return sucesso(await apagarOpcao_(...a), 'Opção apagada.');
}

export async function apagarBloco(...a: Parameters<typeof apagarBloco_>) {
  return sucesso(await apagarBloco_(...a), 'Bloco apagado.');
}

export async function alterarEquipaMarcacao(...a: Parameters<typeof alterarEquipaMarcacao_>) {
  return sucesso(await alterarEquipaMarcacao_(...a), 'Equipa do doente guardada.');
}

export async function reporMarcacao(...a: Parameters<typeof reporMarcacao_>) {
  return sucesso(await reporMarcacao_(...a), 'Cancelamento revertido: o doente voltou à sessão.');
}

export async function desconfirmarMarcacao(...a: Parameters<typeof desconfirmarMarcacao_>) {
  return sucesso(await desconfirmarMarcacao_(...a), 'Confirmação desfeita: a marcação voltou a “marcado”.');
}

export async function registarCirurgia(...a: Parameters<typeof registarCirurgia_>) {
  return sucesso(await registarCirurgia_(...a), 'Cirurgia registada: o doente saiu da lista de espera.');
}

export async function editarCirurgia(...a: Parameters<typeof editarCirurgia_>) {
  return sucesso(await editarCirurgia_(...a), 'Registo da cirurgia guardado.');
}

export async function desfazerCirurgia(...a: Parameters<typeof desfazerCirurgia_>) {
  return sucesso(await desfazerCirurgia_(...a), 'Registo da cirurgia desfeito.');
}

export async function reordenarSessao(...a: Parameters<typeof reordenarSessao_>) {
  return sucesso(await reordenarSessao_(...a), 'Ordem do dia atualizada.');
}

/** Sessões de um único dia (separador de um dia passado, carregado quando se clica nele). */
export async function sessoesDoDia(blocoId: number, data: string): Promise<{ sessoes: SessaoMapa[] } | { erro: string }> {
  const u = await exigeUtilizador();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return { erro: 'Data inválida.' };
  }

  const bloco = (await blocosDoUtilizador(u.id)).find((b) => b.id === blocoId);

  if (!bloco) {
    return { erro: 'Sem acesso a este bloco.' };
  }

  const { sessoes } = await dadosMapa(blocoId, data, data, bloco.perfil, u.id);

  return { sessoes };
}

export async function guardarVersao(...a: Parameters<typeof guardarVersao_>) {
  return sucesso(await guardarVersao_(...a), 'Versão da escala guardada.');
}

export async function restaurarVersao(...a: Parameters<typeof restaurarVersao_>) {
  return sucesso(await restaurarVersao_(...a), 'Escala restaurada. Foi guardada uma versão do estado anterior.');
}

export async function apagarVersao(...a: Parameters<typeof apagarVersao_>) {
  return sucesso(await apagarVersao_(...a), 'Versão apagada.');
}
