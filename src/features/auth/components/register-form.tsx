"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerAction } from "@/features/auth/actions";
import { initialActionState } from "@/types/actions";

type RegisterFormProps = {
  defaultEmail?: string;
};

export function RegisterForm({ defaultEmail }: RegisterFormProps) {
  const [state, formAction] = useActionState(
    registerAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormAlert state={state} />

      <div className="space-y-1.5">
        <Label htmlFor="name">Seu nome</Label>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          placeholder="Maria Silva"
          aria-invalid={Boolean(state.fieldErrors?.name)}
          required
        />
        <FieldError messages={state.fieldErrors?.name} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={defaultEmail}
          placeholder="voce@empresa.com"
          aria-invalid={Boolean(state.fieldErrors?.email)}
          required
        />
        <FieldError messages={state.fieldErrors?.email} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="password">Senha</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(state.fieldErrors?.password)}
            required
          />
          <FieldError messages={state.fieldErrors?.password} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="passwordConfirmation">Confirmar senha</Label>
          <Input
            id="passwordConfirmation"
            name="passwordConfirmation"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(state.fieldErrors?.passwordConfirmation)}
            required
          />
          <FieldError messages={state.fieldErrors?.passwordConfirmation} />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Mínimo de 8 caracteres, com pelo menos uma letra e um número.
      </p>

      <SubmitButton
        className="h-10 w-full"
        size="lg"
        pendingLabel="Criando conta..."
      >
        Criar conta
      </SubmitButton>

      <p className="text-center text-sm text-muted-foreground">
        Já tem uma conta?{" "}
        <Link
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Entrar
        </Link>
      </p>
    </form>
  );
}
