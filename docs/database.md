# Banco de dados

## Convenções

| Item               | Convenção                                         |
| ------------------ | ------------------------------------------------- |
| Primary keys       | UUID                                              |
| Models Prisma      | PascalCase                                        |
| Campos             | camelCase                                         |
| Tabelas PostgreSQL | snake_case via `@@map`                            |
| Dinheiro           | `Decimal(19,2)`                                   |
| Datas              | `timestamp` em UTC para instantes                 |
| Timestamps         | `createdAt` e `updatedAt`                         |
| Multi-tenancy      | `organizationId` em toda entidade de negócio      |
| Exclusão           | Arquivamento/cancelamento quando houver histórico |

## Multi-tenancy

Estratégia: **shared database + shared schema + `organizationId`**.

- Toda consulta de negócio filtra pelo `organizationId` autorizado.
- O servidor resolve a organização ativa, consulta o membership e valida a
  permissão antes de qualquer query.
- O `organizationId` recebido do cliente não é confiável.

### Integridade referencial

Relações entre entidades do mesmo tenant usam chave estrangeira composta. Isso
impede, no banco, que uma transação da organização A referencie uma conta da
organização B.

```prisma
model FinancialAccount {
  id             String @id @default(uuid())
  organizationId String

  @@unique([organizationId, id])
}

model Transaction {
  id                 String @id @default(uuid())
  organizationId     String
  financialAccountId String

  financialAccount FinancialAccount @relation(fields: [organizationId, financialAccountId], references: [organizationId, id])
}
```

Relações obrigatórias usam FK composta (`Transaction` → conta, `Invoice` →
cliente, `Payment` → cobrança). Relações opcionais (`Transaction` → categoria e
cliente) são validadas no domínio, porque uma FK composta com campo opcional
exigiria `SetNull` em `organizationId`, que é obrigatório.

## Entidades implementadas

**Identidade:** `User` (`passwordHash`, `tokenVersion`), `Account`, `Session`,
`VerificationToken`, `AuthToken`.

**Organização:** `Organization`, `Membership` (`OWNER`, `ADMIN`, `MEMBER`),
`Invitation`.

**Financeiro:** `FinancialAccount`, `Category`, `Transaction`. `Transfer` fica
para uma evolução.

**Comercial:** `Customer`, `Invoice`, `InvoiceItem`, `Payment`.

**SaaS/auditoria:** `Subscription`, `AuditLog`, `ProcessedWebhookEvent`.

## Regras estruturais

- `Membership` tem `@@unique([userId, organizationId])`.
- `Category.type` (`INCOME`/`EXPENSE`) precisa ser compatível com
  `Transaction.type`.
- `Transaction.amount` é positivo; o tipo define entrada ou saída.
- `Invoice.status` e `Transaction.status` usam enums persistidos; `OVERDUE`
  quando derivado deve ter uma estratégia única e documentada.
- `Invoice.subtotal`, `discount` e `total` são snapshots; `amountPaid` é
  atualizado transacionalmente junto com `Payment`.
- `InvoiceItem` guarda descrição e preço como snapshot.
- `Payment` permite pagamentos parciais e nunca ultrapassa o saldo devido sem
  regra explícita.
- `ProcessedWebhookEvent` tem `@@unique([provider, externalEventId])`.
- `AuthToken` e `Invitation` armazenam apenas `tokenHash`, nunca o token puro.
- `Invitation` expirado é atualizado para `EXPIRED` antes de listar os convites;
  o aceite também valida `expiresAt` e `status`.
- `Organization.archivedAt` remove a organização da lista de organizações ativas
  sem apagar dados financeiros.
- CPF/CNPJ é validado no domínio antes de persistir.
- Saldo de conta não é materializado: é derivado de saldo inicial + transações
  `PAID` (receitas menos despesas).
- `OVERDUE` não é persistido; é derivado de `PENDING` + `dueDate` no passado.
- Cancelamento mantém `paidAt` e grava `cancelledAt`/`cancellationReason`.
- `Organization.invoiceSequence` garante numeração sequencial por tenant.
- `Payment` tem `@@unique([organizationId, idempotencyKey])` e
  `transactionId` único.
- Pagamentos usam `SELECT FOR UPDATE` na invoice e isolamento `Serializable` para
  evitar concorrência.
- `Invoice.amountPaid` é atualizado transacionalmente com o `Payment`.
- `Subscription` é único por organização e guarda `plan`, `status`, IDs Stripe,
  preço, período e cancelamento.
- `ProcessedWebhookEvent` tem `@@unique([provider, externalEventId])` e status
  `PROCESSING`/`PROCESSED`/`FAILED`.
- Não houve migration nova na Fase 6: os modelos de assinatura e webhook já
  existiam desde o schema inicial.

## Checks no banco

A migration inicial adiciona constraints que o schema Prisma não expressa:

- `transactions.amount > 0`; `PAID` exige `paidAt`; `CANCELLED` exige
  `cancelledAt`.
- `invoices`: valores não negativos, `total = subtotal - discount`,
  `0 <= amountPaid <= total`, `PAID` exige `amountPaid = total`, `dueDate >=
issueDate`.
- `invoice_items`: quantidade positiva, preços não negativos.
- `payments.amount > 0`.

## Índices iniciais

| Tabela         | Índice                              |
| -------------- | ----------------------------------- |
| `User`         | `email` UNIQUE                      |
| `Organization` | `slug` UNIQUE                       |
| `Membership`   | `[userId, organizationId]` UNIQUE   |
| `Membership`   | `[organizationId, role]`            |
| `Customer`     | `[organizationId, name]`            |
| `Transaction`  | `[organizationId, transactionDate]` |
| `Transaction`  | `[organizationId, status]`          |
| `Transaction`  | `[organizationId, categoryId]`      |
| `Invoice`      | `[organizationId, dueDate]`         |
| `Invoice`      | `[organizationId, status]`          |
| `Invitation`   | `[organizationId, status]`          |
| `Invitation`   | `[email]`                           |
| `AuditLog`     | `[organizationId, createdAt]`       |

Revisar com consultas reais e `EXPLAIN ANALYZE`; evitar indexação excessiva.

## Migrations

- Migrations são versionadas em `prisma/migrations`.
- Nunca editar uma migration já aplicada; criar outra.
- `prisma migrate dev` não roda seed automaticamente no Prisma 7.
- O seed fica em `prisma/seed.ts` e é executado com `npm run db:seed`.
- A migration inicial foi versionada com FKs compostas e checks financeiros.

```bash
npm run db:migrate -- --name nome_da_migration
npm run db:deploy
npm run db:seed
```

## Dinheiro e timezone

- Nunca usar `float` para dinheiro.
- Cálculos usam `Prisma.Decimal` ou `decimal.js` no servidor.
- Serializar valores para o cliente como string.
- Instantes em UTC; datas civis de vencimento são tratadas como `YYYY-MM-DD`.
- Formatação de moeda e data fica em `src/lib/format.ts`.
