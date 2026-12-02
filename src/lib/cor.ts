/** Cor estável de cada cirurgião (ângulo áureo, para cores bem distintas), usada para identificar os doentes. */
export function corCirurgiao(id: number) {
  const h = Math.round((id * 137.508) % 360);

  return {
    /** barra lateral e pontos */
    forte: `hsl(${h} 65% 50%)`,
    /** fundo suave, funciona em claro e escuro */
    suave: `hsl(${h} 65% 50% / 0.09)`,
  };
}
