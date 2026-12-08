# Deploy

## Alvo recomendado

- **Aplicação:** Vercel (Node.js 24) ou plataforma compatível com Next.js 16.
- **Banco:** PostgreSQL gerenciado (Neon, Supabase, RDS ou equivalente).
- **E-mail:** Resend.
- **Assinaturas:** Stripe.
- **Armazenamento de backups:** bucket privado criptografado.

## Variáveis de ambiente

| Variável                                | Obrigatória  | Observação                             |
| --------------------------------------- | ------------ | -------------------------------------- |
| `DATABASE_URL`                          | sim          | connection string do PostgreSQL        |
| `AUTH_SECRET`                           | sim          | mínimo 32 caracteres                   |
| `AUTH_URL`                              | recomendada  | URL pública da aplicação               |
| `NEXT_PUBLIC_APP_URL`                   | sim          | URL pública, usada em links e webhooks |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | opcional     | login Google                           |
| `RESEND_API_KEY` / `EMAIL_FROM`         | recomendada  | verificação, reset e convites          |
| `STRIPE_SECRET_KEY`                     | para billing | server-side                            |
| `STRIPE_WEBHOOK_SECRET`                 | para billing | assinatura do webhook                  |
| `STRIPE_PRICE_PRO_MONTHLY`              | para billing | price ID do plano Pro                  |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`    | opcional     | evolução de checkout embutido          |

Nunca colocar segredos em `NEXT_PUBLIC_*`.

## Passos

1. Criar o banco PostgreSQL gerenciado.
2. Configurar as variáveis no provedor.
3. Rodar migrations de produção:

   ```bash
   npm run db:deploy
   ```

4. Fazer o build:

   ```bash
   npm run build
   ```

5. Publicar a aplicação.
6. Configurar domínio e HTTPS.
7. Configurar o webhook do Stripe:

   ```text
   https://seu-dominio.com/api/webhooks/stripe
   ```

8. Se for ambiente de demonstração, rodar o seed **uma vez**:

   ```bash
   npm run db:seed
   ```

   Nunca rodar seed em produção com dados reais.

9. Validar:

   ```bash
   curl https://seu-dominio.com/api/health
   ```

## Migrations

- Desenvolvimento: `npm run db:migrate`.
- Produção: **somente** `npm run db:deploy`.
- Nunca editar migration aplicada.
- Fazer backup antes de migrations destrutivas.

## Domínio e HTTPS

- Apontar o domínio para o provedor.
- Forçar HTTPS.
- Atualizar `AUTH_URL` e `NEXT_PUBLIC_APP_URL` com `https://`.
- O `next.config.ts` aplica HSTS quando a URL pública é HTTPS.

## Observabilidade

- Logs estruturados em JSON via `src/lib/logger.ts`.
- Eventos Stripe registrados em `processed_webhook_events`.
- Healthcheck em `/api/health`.
- Páginas de erro amigáveis em `error.tsx`/`global-error.tsx`.
- Recomendado: Sentry ou equivalente, alertas de erro 5xx e monitoramento do
  healthcheck.
- Não logar senhas, tokens, cookies ou payloads sensíveis.

## Rollback

1. Reverter o deploy para a versão anterior.
2. Se houver migration incompatível, restaurar backup em banco separado e
   avaliar migração reversa.
3. Revalidar `/api/health`, login, dashboard e billing.

## Checklist pós-deploy

- [ ] `/api/health` responde `ok`.
- [ ] Login e logout funcionam.
- [ ] Cadastro e onboarding criam organização.
- [ ] Transações, contas e categorias carregam.
- [ ] Cobrança e pagamento parcial geram transação.
- [ ] Dashboard e relatórios carregam.
- [ ] CSV baixa.
- [ ] PDF abre para Pro.
- [ ] Webhook Stripe entrega eventos.
- [ ] E-mail de verificação/reset/convite chega.
- [ ] Backup agendado configurado.
