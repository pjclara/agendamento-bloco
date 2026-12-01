'use client';

import { useActionState, useState, useTransition } from 'react';
import { ativarHorario, criarHorario, gerarSessoes, removerHorario } from '@/app/actions';

type Pessoa = { id: number; nome: string };
type Horario = {
  id: number;
  diaSemana: number;
  inicio: string;
  fim: string;
  ativo: boolean;
  cirurgiao: string;
  ajudante: string | null;
  anestesista: string | null;
};

const DIAS = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const campo = 'rounded border border-gray-300 px-2 py-1 text-sm';

export default function Horarios({ blocoId, horarios, equipa }: { blocoId: number; horarios: Horario[]; equipa: Pessoa[] }) {
  const [estado, acao, aEnviar] = useActionState(criarHorario, undefined);
  const [msg, setMsg] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const [de, setDe] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [semanas, setSemanas] = useState(8);

  const executar = (fn: () => Promise<{ erro?: string; info?: string } | undefined>) =>
    iniciar(async () => {
      const r = await fn();
      setMsg(r?.erro ?? null);
      setInfo(r?.info ?? null);
    });

  const select = (nome: string, rotulo: string, obrigatorio: boolean) => (
    <label className="text-xs text-gray-600">
      {rotulo}
      <select name={nome} required={obrigatorio} className={campo + ' block'}>
        {!obrigatorio && <option value="">—</option>}
        {equipa.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-4">
      <form action={acao} className="rounded border border-gray-200 bg-white p-3 flex flex-wrap items-end gap-3">
        <input type="hidden" name="bloco_id" value={blocoId} />
        <label className="text-xs text-gray-600">
          Dia
          <select name="dia_semana" className={campo + ' block'}>
            {DIAS.slice(1, 6).map((d, i) => (
              <option key={d} value={i + 1}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-gray-600">
          Início
          <input type="time" name="inicio" required defaultValue="08:00" className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Fim
          <input type="time" name="fim" required defaultValue="14:00" className={campo + ' block'} />
        </label>
        {select('cirurgiao_id', 'Cirurgião', true)}
        {select('ajudante_id', 'Ajudante', false)}
        {select('anestesista_id', 'Anestesista', false)}
        <button disabled={aEnviar} className="rounded bg-indigo-600 text-white px-3 py-1.5 text-sm disabled:opacity-50">
          Adicionar
        </button>
        {estado?.erro && <p className="w-full text-sm text-red-600">{estado.erro}</p>}
      </form>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-gray-600">
          A partir de
          <input type="date" value={de} onChange={(e) => setDe(e.target.value)} className={campo + ' block'} />
        </label>
        <label className="text-xs text-gray-600">
          Semanas
          <input
            type="number"
            min={1}
            max={52}
            value={semanas}
            onChange={(e) => setSemanas(Number(e.target.value))}
            className={campo + ' block w-20'}
          />
        </label>
        <button
          disabled={ocupado || !de}
          onClick={() => executar(() => gerarSessoes(blocoId, de, semanas))}
          className="rounded border border-indigo-600 text-indigo-700 px-3 py-1.5 text-sm hover:bg-indigo-50 disabled:opacity-50"
        >
          Gerar sessões
        </button>
        <span className="text-xs text-gray-500">Corre também automaticamente à segunda-feira (próximas 8 semanas).</span>
      </div>

      {info && <p className="text-sm text-green-700">{info}</p>}
      {msg && <p className="text-sm text-red-600">{msg}</p>}

      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-600">
            <tr>
              <th className="px-3 py-2">Dia</th>
              <th className="px-3 py-2">Horário</th>
              <th className="px-3 py-2">Cirurgião</th>
              <th className="px-3 py-2">Ajudante</th>
              <th className="px-3 py-2">Anestesista</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {horarios.map((h) => (
              <tr key={h.id} className={h.ativo ? '' : 'text-gray-400'}>
                <td className="px-3 py-2">{DIAS[h.diaSemana]}</td>
                <td className="px-3 py-2">
                  {h.inicio}–{h.fim}
                </td>
                <td className="px-3 py-2">{h.cirurgiao}</td>
                <td className="px-3 py-2">{h.ajudante ?? '—'}</td>
                <td className="px-3 py-2">{h.anestesista ?? '—'}</td>
                <td className="px-3 py-2 text-right space-x-3">
                  <button className="hover:underline" onClick={() => executar(() => ativarHorario(h.id, !h.ativo))}>
                    {h.ativo ? 'Desativar' : 'Ativar'}
                  </button>
                  <button
                    className="text-red-600 hover:underline"
                    onClick={() => window.confirm('Apagar este horário? As sessões já geradas mantêm-se (e passam a poder ser editadas e apagadas).') && executar(() => removerHorario(h.id))}
                  >
                    Apagar
                  </button>
                </td>
              </tr>
            ))}
            {horarios.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-4 text-center text-gray-400">
                  Ainda sem horários semanais.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
