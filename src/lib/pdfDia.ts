import type { SessaoDia } from '@/components/CalendarioMensal';

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Abre a listagem de cirurgias do dia numa janela pronta a imprimir ou guardar como PDF. */
export function abrirPdfDia(data: string, sessoes: SessaoDia[], bloco?: string) {
  const titulo = new Date(data + 'T12:00:00').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const corpo = sessoes
    .map((s) => {
      const linhas = s.lista.length
        ? s.lista
            .map(
              (d, i) =>
                `<tr><td>${i + 1}</td><td>${esc(d.doente)}</td><td>${esc(d.processo)}</td><td>${esc(d.intervencao)}</td><td>${d.duracaoMin} min</td><td>${esc(d.estado)}</td><td>${esc(d.notas ?? '')}</td></tr>`,
            )
            .join('')
        : '<tr><td colspan="7">Sem doentes marcados.</td></tr>';

      return `<h2>${s.inicio}–${s.fim} · ${esc(s.cirurgiao)}</h2><table><thead><tr><th>#</th><th>Doente</th><th>Processo</th><th>Intervenção</th><th>Duração</th><th>Estado</th><th>Notas</th></tr></thead><tbody>${linhas}</tbody></table>`;
    })
    .join('');

  const w = window.open('', '_blank');

  if (!w) return false;

  w.document.write(`<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>Cirurgias ${data}</title><style>
body{font:12px system-ui,sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0;text-transform:capitalize}h2{font-size:14px;margin:18px 0 6px}
p{margin:2px 0 0;color:#555}table{width:100%;border-collapse:collapse}th,td{border:1px solid #bbb;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eee}
@media print{body{margin:0}}</style></head><body><h1>${esc(titulo)}</h1>${bloco ? `<p>${esc(bloco)}</p>` : ''}${corpo}<script>onload=()=>print()</script></body></html>`);
  w.document.close();

  return true;
}
