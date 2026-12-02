'use client';

import { CalendarHeart, LoaderCircle } from 'lucide-react';
import { useActionState } from 'react';
import { useToastEstado } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { entrar } from '../actions';

export default function Login() {
  const [estado, acao, aEnviar] = useActionState(entrar, undefined);
  useToastEstado(estado);

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-b from-accent/60 to-background p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground shadow-md">
            <CalendarHeart className="size-6" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Agendamento dos blocos</h1>
            <p className="text-sm text-muted-foreground">Entre com a sua conta para continuar.</p>
          </div>
        </div>

        <Card>
          <form action={acao} className="space-y-4 p-6">
            <label className="block space-y-1.5 text-sm font-medium">
              Email
              <Input name="email" type="email" required autoComplete="username" placeholder="nome@instituicao.pt" />
            </label>

            <label className="block space-y-1.5 text-sm font-medium">
              Palavra-passe
              <Input name="palavra_passe" type="password" required autoComplete="current-password" />
            </label>

            <Button type="submit" disabled={aEnviar} className="w-full">
              {aEnviar && <LoaderCircle className="animate-spin" />}
              Entrar
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
