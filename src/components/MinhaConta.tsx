'use client';

import { KeyRound, LoaderCircle, UserRound } from 'lucide-react';
import { atualizarConta, mudarPalavra } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { useRef } from 'react';
import { useAcaoForm } from './useAcaoForm';

const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

export default function MinhaConta({ nome, email }: { nome: string; email: string }) {
  const refPalavra = useRef<HTMLFormElement>(null);
  const [guardar, aGuardar] = useAcaoForm(atualizarConta);
  const [mudar, aMudar] = useAcaoForm(mudarPalavra, () => refPalavra.current?.reset());

  return (
    <>
      <PageHeader titulo="A minha conta" descricao="Os seus dados de acesso." />

      <div className="grid max-w-3xl gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-4 text-primary" />
              Dados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form action={guardar} className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-full bg-accent text-base font-semibold text-accent-foreground">{iniciais(nome)}</span>
                <p className="text-sm text-muted-foreground">{email}</p>
              </div>
              <Field rotulo="Nome">
                <Input name="nome" defaultValue={nome} required />
              </Field>
              <Field rotulo="Email" dica="É o email que usa para entrar.">
                <Input name="email" type="email" defaultValue={email} required autoComplete="username" />
              </Field>
              <Button disabled={aGuardar}>
                {aGuardar && <LoaderCircle className="animate-spin" />}
                Guardar
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary" />
              Palavra-passe
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form ref={refPalavra} action={mudar} className="space-y-4">
              <Field rotulo="Palavra-passe atual">
                <Input name="atual" type="password" required autoComplete="current-password" />
              </Field>
              <Field rotulo="Nova palavra-passe" dica="Mínimo de 10 caracteres.">
                <Input name="nova" type="password" required minLength={10} autoComplete="new-password" />
              </Field>
              <Field rotulo="Repetir nova palavra-passe">
                <Input name="confirmacao" type="password" required minLength={10} autoComplete="new-password" />
              </Field>
              <Button disabled={aMudar}>
                {aMudar && <LoaderCircle className="animate-spin" />}
                Mudar palavra-passe
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
