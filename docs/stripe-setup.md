# Ativação do Stripe

> **Status:** adiada para o checklist de lançamento. A aplicação funciona sem
> Stripe; checkout e portal ficam desabilitados até as chaves serem configuradas.

## Quando ativar

Ative antes de:

- fazer o deploy final;
- gravar screenshots ou vídeo de portfólio;
- apresentar a demo com upgrade funcionando.

Use **Test Mode** nessa etapa. Live Mode só é necessário para cobrar clientes
reais.

## 1. Criar produto e preço

No Stripe Dashboard (Test Mode):

1. Acesse **Products** → **Add product**.
2. Nome sugerido: `Finora Pro`.
3. Preço recorrente mensal, por exemplo `R$ 49,00`.
4. Copie o **Price ID** (`price_...`).

## 2. Configurar variáveis

No `.env` local ou no ambiente de deploy:

```env
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PRICE_PRO_MONTHLY="price_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
```

- `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO_MONTHLY` e `STRIPE_WEBHOOK_SECRET` são
  server-side.
- A publishable key não é necessária para o fluxo atual de Checkout por
  redirecionamento, mas fica reservada para evoluções.
- Nunca commitar valores reais.

## 3. Webhook local

Com a Stripe CLI autenticada:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copie o `whsec_...` exibido para `STRIPE_WEBHOOK_SECRET` e reinicie o `npm run
dev`.

Eventos usados:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

## 4. Webhook em produção

No Stripe Dashboard → **Developers** → **Webhooks** → **Add endpoint**:

```text
https://seu-dominio.com/api/webhooks/stripe
```

Selecione os quatro eventos acima e copie o signing secret para
`STRIPE_WEBHOOK_SECRET` no ambiente de deploy.

## 5. Testar upgrade

1. Entre na organização Free com o proprietário.
2. Acesse `/settings/billing`.
3. Clique em **Assinar Pro**.
4. Use o cartão de teste `4242 4242 4242 4242`, data futura e CVC qualquer.
5. Aguarde o redirecionamento para `/settings/billing?checkout=success`.
6. Confirme que o webhook chegou e o plano virou Pro.

Não considere o upgrade concluído apenas pelo redirecionamento. A confirmação
vem do webhook verificado.

## 6. Verificar no banco

```sql
select plan, status, "stripeSubscriptionId", "currentPeriodEnd"
from subscriptions
where "organizationId" = '<id-da-organizacao>';
```

O plano deve estar `PRO` com status `ACTIVE` ou `TRIALING`.

## 7. Testar cancelamento

1. Clique em **Gerenciar assinatura** (abre o Billing Portal).
2. Cancele a assinatura no portal.
3. O evento `customer.subscription.updated` ou `deleted` deve chegar.
4. O plano deve voltar para `FREE` e o status ficar `CANCELED`.

## Troubleshooting

**Checkout desabilitado**

- `STRIPE_SECRET_KEY` ou `STRIPE_PRICE_PRO_MONTHLY` ausentes.
- Reinicie o servidor após alterar `.env`.

**Webhook retorna 400**

- `STRIPE_WEBHOOK_SECRET` incorreto ou de outro endpoint.
- O corpo bruto precisa ser usado na verificação; não alterar o Route Handler.

**Webhook retorna 503**

- Chaves Stripe não configuradas no ambiente.
- Em produção, confirme as variáveis no provedor de deploy.

**Pagamento aprovado, mas plano continua Free**

- O webhook não chegou ou falhou.
- Veja `processed_webhook_events` e os logs do servidor.
- Reenvie o evento pelo Stripe Dashboard.

**Evento duplicado**

- É esperado. `ProcessedWebhookEvent` evita reprocessamento.
- A sincronização de assinatura é idempotente.

## Segurança

- Segredos apenas server-side.
- Webhook valida assinatura com corpo bruto.
- Nenhum recurso Pro é liberado por URL de sucesso.
- Limites de plano são validados em cada operação no servidor.
- Live Mode só deve ser ativado quando houver cobrança real.
