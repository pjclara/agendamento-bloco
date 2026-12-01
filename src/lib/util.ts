/** Erro com mensagem própria para o utilizador (permissões, regras de negócio). */
export class ErroNegocio extends Error {}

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
