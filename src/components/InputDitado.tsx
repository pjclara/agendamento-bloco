'use client';

import { Mic, MicOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';

type Reconhecimento = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

const NUMEROS: Record<string, string> = { zero: '0', um: '1', uma: '1', dois: '2', duas: '2', três: '3', tres: '3', quatro: '4', cinco: '5', seis: '6', sete: '7', oito: '8', nove: '9' };

/** "nome": primeiras letras em maiúscula. "numero": junta dígitos e letras ditos (sem espaços). */
function limpar(texto: string, modo: 'nome' | 'numero') {
  if (modo === 'numero') {
    return texto
      .split(/\s+/)
      .map((p) => NUMEROS[p.toLowerCase()] ?? p)
      .join('')
      .replace(/[^0-9a-zA-Z/-]/g, '');
  }

  return texto.replace(/\p{L}[\p{L}'’-]*/gu, (p) => (['de', 'da', 'do', 'das', 'dos', 'e'].includes(p.toLowerCase()) ? p.toLowerCase() : p[0].toUpperCase() + p.slice(1).toLowerCase()));
}

/** Campo de texto com botão de microfone: o texto ditado preenche o campo (reconhecimento de voz do browser). */
export default function InputDitado({ modo, className, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { modo: 'nome' | 'numero' }) {
  const ref = useRef<HTMLInputElement>(null);
  const rec = useRef<Reconhecimento | null>(null);
  const [suportado, setSuportado] = useState(false);
  const [aOuvir, setAOuvir] = useState(false);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Reconhecimento; webkitSpeechRecognition?: new () => Reconhecimento };
    setSuportado(!!(w.SpeechRecognition ?? w.webkitSpeechRecognition));

    return () => rec.current?.stop();
  }, []);

  const alternar = () => {
    if (aOuvir) {
      rec.current?.stop();

      return;
    }

    const w = window as unknown as { SpeechRecognition?: new () => Reconhecimento; webkitSpeechRecognition?: new () => Reconhecimento };
    const Classe = w.SpeechRecognition ?? w.webkitSpeechRecognition;

    if (!Classe || !ref.current) return;

    const r = new Classe();
    r.lang = 'pt-PT';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      const dito = limpar(e.results[0][0].transcript, modo);
      const el = ref.current;

      if (el && dito) {
        // escreve pelo setter nativo para o React/formulário verem a mudança
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, dito);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };
    r.onend = () => setAOuvir(false);
    r.onerror = () => setAOuvir(false);
    rec.current = r;
    setAOuvir(true);
    r.start();
  };

  return (
    <div className="relative">
      <Input ref={ref} className={cn(suportado && 'pr-10', className)} {...p} />
      {suportado && (
        <button
          type="button"
          onClick={alternar}
          aria-label={aOuvir ? 'Parar de ditar' : 'Ditar'}
          title={aOuvir ? 'A ouvir… clique para parar' : 'Ditar por voz'}
          className={cn('absolute right-1 top-1 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground', aOuvir && 'animate-pulse bg-destructive/10 text-destructive')}
        >
          {aOuvir ? <MicOff className="size-4" /> : <Mic className="size-4" />}
        </button>
      )}
    </div>
  );
}
