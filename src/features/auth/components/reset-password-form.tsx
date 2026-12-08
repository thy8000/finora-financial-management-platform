"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FieldError } from "@/components/shared/field-error";
import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordAction } from "@/features/auth/actions";
import { initialActionState } from "@/types/actions";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useActionState(
    resetPasswordAction,
    initialActionState,
  );

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />

      <FormAlert state={state} />

      <div className="space-y-1.5">
        <Label htmlFor="password">Nova senha</Label>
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
        <Label htmlFor="passwordConfirmation">Confirmar nova senha</Label>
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

      <SubmitButton
        className="h-10 w-full"
        size="lg"
        pendingLabel="Salvando..."
      >
        Redefinir senha
      </SubmitButton>

      <p className="text-center text-sm text-muted-foreground">
        <Link
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Voltar ao login
        </Link>
      </p>
    </form>
  );
}
