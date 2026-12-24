/** Erro com mensagem própria para o utilizador (permissões, regras de negócio). */
export class ErroNegocio extends Error {}

export type DoenteExistente = { id: number; nome: string; numeroProcesso: string };

/** O n.º de processo já é de um doente com outro nome: pede confirmação antes de o reaproveitar. */
export class ErroDoenteExistente extends ErroNegocio {
  constructor(public doente: DoenteExistente) {
    super('Confirme o doente: o n.º de processo já está registado com outro nome.');
  }
}

/** Compara nomes sem ligar a maiúsculas, acentos nem espaços a mais. */
export function mesmoNome(a: string, b: string): boolean {
  const n = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ').toLowerCase();

  return n(a) === n(b);
}

export const hoje = (): string =>
  new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' }); // AAAA-MM-DD

export function somarDias(data: string, dias: number): string {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

/** Segunda-feira da semana de uma data AAAA-MM-DD. */
export function segundaDaSemana(data: string): string {
  const [a, m, d] = data.split('-').map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay(); // 0 = domingo
  return somarDias(data, -((dia + 6) % 7));
}

/** Dia da semana ISO: 1 = segunda ... 7 = domingo. */
export function diaSemanaIso(data: string): number {
  const [a, m, d] = data.split('-').map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
  return dia === 0 ? 7 : dia;
}

export function diasEntre(de: string, ate: string): number {
  const t = (s: string) => {
    const [a, m, d] = s.split('-').map(Number);
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((t(ate) - t(de)) / 86_400_000);
}

export const hhmm = (t: string): string => t.slice(0, 5);

export function minutosEntre(inicio: string, fim: string): number {
  const m = (t: string) => {
    const [h, min] = t.split(':').map(Number);
    return h * 60 + min;
  };
  return m(fim) - m(inicio);
}
