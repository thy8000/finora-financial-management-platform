# Finora

[![CI](https://github.com/thy8000/finora-financial-management-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/thy8000/finora-financial-management-platform/actions/workflows/ci.yml)

Plataforma SaaS de gestão financeira para pequenas empresas e prestadores de
serviços. O projeto centraliza receitas, despesas, contas, clientes, cobranças e
relatórios em uma aplicação multi-tenant, com foco em consistência financeira e
segurança.

> **Status:** Fases 1–7 implementadas: fundação, autenticação/organizações,
> financeiro, cobranças, dashboard, Stripe/planos e qualidade/operação. O deploy
> público depende de credenciais de hospedagem, banco e domínio.

## Stack

| Camada       | Tecnologia                              |
| ------------ | --------------------------------------- |
| Framework    | Next.js 16.5 (App Router)               |
| Linguagem    | TypeScript 5.9 (strict)                 |
| UI           | Tailwind CSS 4.3 + shadcn/ui (Base UI)  |
| Banco        | PostgreSQL 18                           |
| ORM          | Prisma 7.10 + `@prisma/adapter-pg`      |
| Validação    | Zod 4                                   |
| Formulários  | React Hook Form                         |
| Dinheiro     | `Decimal` no banco + `decimal.js`       |
| Autenticação | Auth.js v5 + Prisma Adapter (JWT)       |
| E-mail       | Resend (opcional em desenvolvimento)    |
| Gráficos     | Recharts 3                              |
| Testes       | Vitest 5 + Testing Library + Playwright |
| Assinaturas  | Stripe 23                               |

## Requisitos

- **Node.js 24 LTS** (o Prisma 7 exige `>= 20.19`; o projeto fixa Node 24).
- **npm 12**.
- **PostgreSQL 18** local (ou uma connection string compatível).

O repositório inclui `.nvmrc`:

```bash
nvm install 24
nvm use 24
```

## Como executar

```bash
# 1. Dependências
npm install

# 2. Variáveis de ambiente
cp .env.example .env
# Gere um AUTH_SECRET:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# 3. Banco local (pede a senha do usuário postgres)
npm run db:setup

# 4. Migration, seed e servidor
npm run db:migrate
npm run db:seed
npm run dev
```

Acesse `http://localhost:3000`.

> Em Linux/macOS, use `sh scripts/setup-db.sh` (ou o comando `psql -U postgres -h
localhost -p 5432 -f scripts/setup-db.sql`). O script cria o role `finora`, o
> banco `finora_dev` e concede `CREATEDB` para o banco sombra das migrations.

### PowerShell bloqueando o npm

Se aparecer o erro `npm.ps1 não pode ser carregado porque a execução de scripts
foi desabilitada`, use o shim `.cmd`:

```powershell
npm.cmd run db:setup
npm.cmd run db:migrate
npm.cmd run db:seed
npm.cmd run dev
```

Ou libere scripts assinados para o seu usuário:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Também é possível rodar o SQL diretamente, sem npm:

```powershell
psql -U postgres -h localhost -p 5432 -f scripts/setup-db.sql
```

### Conta de demonstração

O seed cria uma organização com dados fictícios:

```text
E-mail: demo@finora.app
Senha:  Finora123!
```

A organização demo usa o plano **Pro de demonstração** (sem cobrança Stripe)
para exibir relatórios avançados, PDF e limites ampliados.

## Screenshots

| Dashboard                                       | Relatórios                                     |
| ----------------------------------------------- | ---------------------------------------------- |
| ![Dashboard](docs/screenshots/03-dashboard.png) | ![Relatórios](docs/screenshots/06-reports.png) |

| Transações                                          | Assinatura                                     |
| --------------------------------------------------- | ---------------------------------------------- |
| ![Transações](docs/screenshots/04-transactions.png) | ![Assinatura](docs/screenshots/07-billing.png) |

| Landing                                     | Mobile                                              |
| ------------------------------------------- | --------------------------------------------------- |
| ![Landing](docs/screenshots/01-landing.png) | ![Mobile](docs/screenshots/08-mobile-dashboard.png) |

Todas as imagens estão em [`docs/screenshots`](docs/screenshots).

### Stripe em desenvolvimento

O checkout e o portal ficam disponíveis quando `STRIPE_SECRET_KEY` e
`STRIPE_PRICE_PRO_MONTHLY` estão configurados. O webhook deve apontar para
`/api/webhooks/stripe` com o segredo em `STRIPE_WEBHOOK_SECRET`.

Sem chaves Stripe, a página de assinatura continua exibindo plano, limites e uso,
mas checkout/portal ficam desabilitados. A conta demo usa Pro de demonstração.

### E-mail em desenvolvimento

Sem `RESEND_API_KEY`, nenhum e-mail é enviado. Os links de verificação,
recuperação de senha e convite são impressos no terminal do `npm run dev`.
Para enviar de verdade, configure `RESEND_API_KEY` e `EMAIL_FROM`.

### Verificar o banco

```bash
curl http://localhost:3000/api/health
```

Resposta esperada:

```json
{ "status": "ok", "database": "up", "timestamp": "..." }
```

Se o banco não estiver acessível, o endpoint responde `503` com
`"database": "down"` — sem expor detalhes internos.

## Funcionalidades da Fase 2

- Cadastro com e-mail e senha (bcrypt, custo 12).
- Login, logout e sessão JWT com invalidação por `tokenVersion`.
- Verificação de e-mail com token de uso único (hash SHA-256 no banco).
- Recuperação e redefinição de senha com expiração de 1 hora.
- Criação de organização no onboarding, com categorias padrão.
- Múltiplas organizações por usuário e troca de organização ativa.
- Convite de membros por e-mail, com expiração de 7 dias.
- Reenvio e cancelamento de convites, com atualização de expirados.
- Aceite de convite e criação de membership.
- RBAC com papéis `OWNER`, `ADMIN` e `MEMBER`.
- Edição, arquivamento e transferência de propriedade da organização.
- Remoção de membros e alteração de papéis.
- Rate limiting em login, cadastro, recuperação e convites.
- Encerramento de todas as sessões (“sair de todos os dispositivos”).
- Auditoria de criação/edição/arquivamento da organização, convites, papéis,
  remoções, transferência de propriedade e sessões.
- Validação de CPF/CNPJ quando informado.
- Seed com transações, contas, clientes e cobrança fictícios.

## Funcionalidades da Fase 3

- Contas financeiras com tipo, saldo inicial, ativação e arquivamento.
- Saldo conciliável por conta: saldo inicial + receitas pagas − despesas pagas.
- Categorias de receita e despesa, com cor, contagem de uso e arquivamento.
- Criação, edição e detalhamento de receitas e despesas.
- Status `PENDING`, `PAID` e `CANCELLED`; atraso derivado pelo vencimento.
- Marcar como paga, cancelar com motivo e preservar histórico.
- Regra de categoria compatível com o tipo da transação.
- Filtros por período, tipo, status, conta, categoria e busca textual.
- Paginação de 20 transações por página.
- Resumo de receitas/despesas realizadas e previstas.
- Valores monetários parseados em centavos e persistidos como `Decimal`.
- Auditoria de contas, categorias e transações.
- Testes de regras financeiras, saldo, categoria incompatível e cross-tenant.

## Funcionalidades da Fase 4

- Cadastro e edição de clientes com contato, endereço, CPF/CNPJ e arquivamento.
- Busca de clientes e totais de faturado, recebido e pendente.
- Histórico do cliente com cobranças e transações vinculadas.
- Cobranças com número sequencial por organização, itens, quantidade, preço unitário e desconto.
- Total calculado no servidor: subtotal dos itens − desconto.
- Status `PENDING`, `PARTIALLY_PAID`, `PAID` e `CANCELLED`, com atraso derivado.
- Pagamentos totais e parciais com conta financeira, forma de pagamento e referência.
- Cada pagamento gera exatamente uma transação de receita paga.
- Idempotência por chave de pagamento e bloqueio de cobrança já paga.
- Concorrência serializada por cobrança com `SELECT FOR UPDATE` e isolamento `Serializable`.
- Bloqueio de cancelamento de cobrança com pagamentos.
- Resumo de emitido, recebido, pendente e atrasado.
- Auditoria de clientes, cobranças e pagamentos.

## Funcionalidades da Fase 5

- Dashboard com filtros de 7 dias, 30 dias, 3 meses, 6 meses e intervalo customizado.
- Cards de saldo atual, receitas, despesas, resultado, contas a pagar e a receber.
- Gráfico de receitas vs. despesas e evolução mensal do resultado.
- Despesas por categoria e receitas por cliente com Recharts.
- Distinção explícita entre realizado (pago) e previsto (pendente).
- Últimos lançamentos, próximos vencimentos, transações atrasadas e cobranças atrasadas.
- Página de relatórios com fluxo de caixa realizado/previsto por mês.
- Tabelas de despesas por categoria e receitas por cliente com participação percentual.
- Exportação CSV autenticada e isolada por organização.
- Relatório imprimível em `/reports/print` para salvar em PDF pelo navegador.
- Testes de agregação, filtros de período, CSV e E2E de dashboard/relatórios.

## Funcionalidades da Fase 6

- Planos Free e Pro com limites centralizados em `features/subscriptions/plans`.
- Limites aplicados no servidor para membros, clientes e transações por mês.
- Página `/settings/billing` com plano atual, status, uso e comparativo.
- Checkout Stripe para upgrade e portal de cobrança para gerenciamento.
- Checkout não libera recursos por redirecionamento: a confirmação vem do webhook.
- Webhook Stripe com validação de assinatura, corpo bruto e idempotência.
- Sincronização de status, plano, preço e período da assinatura.
- `ProcessedWebhookEvent` impede processamento duplicado.
- Cancelamento e alterações refletidos pelos eventos do Stripe.
- Relatórios avançados e PDF restritos ao Pro; Free mantém relatórios básicos e CSV.
- Conta demo em Pro de demonstração para portfólio.

## Funcionalidades da Fase 7

- Headers de segurança, CSP e HSTS condicionado a HTTPS.
- Páginas de erro, `global-error`, loading e skeletons.
- Logger estruturado em JSON com redação de campos sensíveis.
- Instrumentação de startup.
- Scripts de backup e restauração do PostgreSQL.
- Guias de deploy, backup, checklist de lançamento e revisão de segurança.
- `SECURITY.md` para reporte de vulnerabilidades.
- Testes E2E de rotas privadas, headers, exportação autenticada e 404.
- Screenshots de portfólio em `docs/screenshots`.

## Scripts

| Comando                    | Descrição                                  |
| -------------------------- | ------------------------------------------ |
| `npm run dev`              | Gera o cliente Prisma e inicia o Next.js   |
| `npm run build`            | Gera o cliente e compila para produção     |
| `npm run start`            | Sobe o build de produção                   |
| `npm run lint`             | ESLint                                     |
| `npm run lint:fix`         | ESLint com correção                        |
| `npm run typecheck`        | Prisma generate + TypeScript               |
| `npm run format`           | Prettier                                   |
| `npm run format:check`     | Verifica formatação                        |
| `npm test`                 | Vitest (testes unitários)                  |
| `npm run test:integration` | Vitest + PostgreSQL (integração)           |
| `npm run test:all`         | Unitários + integração                     |
| `npm run test:watch`       | Vitest em watch                            |
| `npm run test:coverage`    | Cobertura com V8                           |
| `npm run test:e2e`         | Playwright (Chromium)                      |
| `npm run db:generate`      | Gera o Prisma Client                       |
| `npm run db:setup`         | Cria o banco local `finora_dev` (Windows)  |
| `npm run db:migrate`       | Cria/aplica migration de desenvolvimento   |
| `npm run db:deploy`        | Aplica migrations em produção              |
| `npm run db:seed`          | Popula o banco com dados fictícios         |
| `npm run db:backup`        | Gera backup custom do PostgreSQL (Windows) |
| `npm run db:studio`        | Prisma Studio                              |

Antes do primeiro `npm run test:e2e`:

```bash
npx playwright install chromium
```

Os testes E2E de autenticação exigem banco migrado e seed. Quando o
`/api/health` responde `503`, eles são marcados como skipped.

Os testes de integração usam `TEST_DATABASE_URL` quando definida; caso contrário,
usam `DATABASE_URL` e limpam os próprios dados. Eles criam usuários e
organizações temporários com e-mails únicos.

## CI

O workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) roda em cada
push/PR com PostgreSQL 18:

- lint e formatação;
- typecheck;
- testes unitários;
- testes de integração;
- build;
- seed e testes E2E com Playwright.

## Estrutura

```text
finora/
├── prisma/                  # schema, migrations e seed
├── scripts/                 # setup do banco local
├── src/
│   ├── app/                 # rotas (App Router)
│   │   ├── (auth)/          # login, cadastro, recuperação e reset
│   │   ├── (dashboard)/     # dashboard, financeiro, clientes, cobranças e configurações
│   │   ├── api/auth/        # Auth.js e verificação de e-mail
│   │   ├── api/webhooks/    # Stripe
│   │   ├── api/reports/     # exportação CSV
│   │   ├── api/health/      # healthcheck do banco
│   │   ├── invitations/     # aceite de convite
│   │   ├── onboarding/      # criação da primeira organização
│   │   └── page.tsx         # landing page
│   ├── components/
│   │   ├── layout/          # header, footer
│   │   ├── shared/          # formulários e marca
│   │   └── ui/              # shadcn/ui
│   ├── config/              # validação de env
│   ├── features/            # auth, organizations e dashboard
│   ├── lib/                 # prisma, password, tokens, slug, CPF/CNPJ, formatação
│   ├── server/              # auth, permissões, organizações, e-mail
│   └── generated/prisma/    # cliente gerado (não versionado)
├── tests/
│   ├── unit/                # lógica, RBAC, schemas e componentes
│   ├── integration/         # banco, FKs e isolamento multi-tenant
│   └── e2e/                 # Playwright
└── docs/                    # arquitetura, segurança, ADRs
```

## Documentação

- [Arquitetura](docs/architecture.md)
- [Banco de dados](docs/database.md)
- [Segurança](docs/security.md)
- [Revisão de segurança](docs/security-review.md)
- [Regras de negócio](docs/business-rules.md)
- [Testes](docs/testing.md)
- [Ativação do Stripe](docs/stripe-setup.md)
- [Deploy](docs/deployment.md)
- [Backup e recuperação](docs/backup-and-recovery.md)
- [Checklist de lançamento](docs/launch-checklist.md)
- [Decisões arquiteturais (ADRs)](docs/adr/)
- [Política de segurança](SECURITY.md)
- [Planejamento técnico completo](docs/finora-planejamento-tecnico.md)

## Roadmap

- [x] **Fase 1 — Fundação:** Next.js, Tailwind, shadcn/ui, Prisma 7,
      PostgreSQL, env validado, Vitest, Playwright, documentação.
- [x] **Fase 2 — Banco e autenticação:** schema completo, Auth.js, cadastro,
      login, verificação de e-mail, reset, organizações, memberships, RBAC e seed.
- [x] **Fase 3 — Núcleo financeiro:** contas, categorias, transações, status,
      cancelamento, filtros e auditoria.
- [x] **Fase 4 — Clientes e cobranças:** clientes, invoices, itens, pagamentos
      totais/parciais e idempotência.
- [x] **Fase 5 — Dashboard e relatórios:** indicadores, gráficos, CSV e PDF.
- [x] **Fase 6 — Stripe e planos:** checkout, webhooks e entitlements.
- [x] **Fase 7 — Qualidade:** segurança, headers/CSP, erros, logs, backups,
      documentação, screenshots e checklist de lançamento.
- [ ] **Deploy público:** depende de credenciais de hospedagem, banco e domínio.

## Segurança

- Toda operação privada valida sessão, organização ativa, membership e permissão
  **no servidor**.
- O `organizationId` enviado pelo cliente nunca é prova de autorização.
- Sessões JWT incluem `tokenVersion`; trocar a senha invalida sessões antigas.
- Tokens de verificação, reset e convite são armazenados apenas como hash.
- Valores monetários usam `Decimal`, nunca `float`.
- Segredos ficam apenas em variáveis server-side.
- Webhooks e operações financeiras devem ser idempotentes.

Detalhes em [docs/security.md](docs/security.md).

## Observação sobre `npm audit`

O Prisma 7.10 depende de `@prisma/config`, que fixa `effect@3.20.0`. O advisory
GHSA-7589-6fvf-x4pw (ReDoS no parser de schema) afeta apenas a CLI em
desenvolvimento, não o runtime da aplicação. A correção disponível sugerida pelo
`npm audit` é um downgrade para Prisma 6, portanto o risco foi aceito e
documentado até o Prisma 8 estável.

## Licença

Consulte [LICENSE](LICENSE).
