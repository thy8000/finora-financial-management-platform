# Arquitetura

## Estilo

Monolito modular em um único projeto Next.js, organizado por domínio. As camadas
são uma divisão de responsabilidades dentro do mesmo deploy, não serviços
independentes.

1. **Presentation** — páginas, layouts e componentes React.
2. **Application** — Server Actions, Route Handlers e orquestração de casos de
   uso.
3. **Domain** — regras de negócio, políticas, validações e serviços.
4. **Infrastructure** — Prisma/PostgreSQL, Auth.js, Stripe e e-mail.

## Diretórios

| Diretório           | Responsabilidade                                                    |
| ------------------- | ------------------------------------------------------------------- |
| `src/app`           | Rotas, layouts e Route Handlers                                     |
| `src/features`      | Módulos por domínio (components, actions, services, schemas, types) |
| `src/server`        | Auth, permissions e serviços transversais                           |
| `src/lib`           | Prisma Client, formatação e utilitários                             |
| `src/config`        | Validação de variáveis de ambiente                                  |
| `src/components/ui` | Componentes shadcn/ui                                               |
| `tests`             | Unitários, integração e E2E                                         |

Cada feature segue, quando necessário:

```text
features/transactions/
├── components/
├── actions/
├── services/
├── schemas/
└── types/
```

Repositories só entram quando a abstração trouxer benefício real. Consultas
simples podem usar Prisma diretamente no serviço, sempre no servidor.

## Regras de dependência

- Componentes não acessam Prisma.
- Client Components não importam módulos `server-only`.
- Server Actions validam entrada (Zod), sessão, organização e permissão.
- Services concentram regras de negócio e transações ACID.
- Route Handlers são reservados a integrações HTTP externas (webhooks, health).
- Dados enviados ao cliente devem ser serializáveis e sem segredos.

## Decisões específicas desta versão

- **Next.js 16:** o arquivo `middleware.ts` foi renomeado para `proxy.ts`. A
  proteção de rotas não substitui autorização dentro de cada operação. O projeto
  protege as rotas privadas no layout do dashboard e em cada Server Action; não
  há proxy de autenticação nesta fase.
- **Autenticação:** Auth.js v5 no Route Handler `api/auth/[...nextauth]`.
  Credenciais usam sessão JWT com `tokenVersion` para revogação após troca de
  senha (ADR 004). A organização ativa vem de um cookie `HttpOnly` validado
  contra `Membership` em cada request.
- **`cacheComponents` desativado:** o dashboard é dinâmico e depende de cookies
  e dados por organização. Evitamos exigir limites de `Suspense` em todas as
  rotas nesta fase; a decisão pode ser revista com cache explícito por caso de
  uso.
- **Prisma 7 com driver adapter:** o cliente usa `@prisma/adapter-pg` e o
  generator `prisma-client`, com output em `src/generated/prisma`. O Prisma
  Client não é gerado dentro de `node_modules`.
- **Node 24:** exigido pelo Prisma 7 (`>= 20.19`) e alinhado ao LTS atual.

## Fluxo de autenticação

1. `registerAction` valida com Zod, gera hash bcrypt e cria `User` + `AuthToken`.
2. O link de verificação é enviado por e-mail (ou impresso no terminal em dev).
3. `loginAction` aplica rate limiting e chama `signIn("credentials")`.
4. O `authorize` do Auth.js compara a senha com bcrypt e devolve o usuário.
5. O callback `jwt` grava `id` e `tokenVersion` no token e confere a versão no
   banco a cada request.
6. `requireActiveOrganization` lê o cookie de organização, valida o membership e
   redireciona para `/onboarding` quando não há organização.
7. Server Actions de organização validam RBAC antes de gravar e registram
   `AuditLog`.

## Sessões, organização ativa e auditoria

- `getActiveOrganization` lê o cookie `finora_org`, carrega apenas memberships de
  organizações não arquivadas e usa `pickActiveMembership` para fallback seguro.
- `settings/security` permite encerrar todas as sessões incrementando
  `tokenVersion`.
- `settings/audit` lista as últimas 100 ações da organização para `OWNER` e
  `ADMIN`.
- Ações de organização, membros, convites e sessões registram `AuditLog` na
  mesma transação de banco quando aplicável.

## Núcleo financeiro

- `features/accounts`: services de conta, saldo conciliável e arquivamento.
- `features/categories`: categorias por tipo, cor e uso.
- `features/transactions`: schemas, services transacionais, queries com filtros e
  components de formulário/status.
- Server Actions validam sessão, organização, RBAC e Zod antes de chamar o
  service.
- Services validam regras de domínio e gravam a entidade + `AuditLog` na mesma
  transação Prisma.
- Dinheiro é parseado em centavos na borda e manipulado com `decimal.js`; nunca
  com aritmética de ponto flutuante em `number`.
- `getAccountsWithBalances` agrega apenas transações `PAID`.
- Atraso é derivado em tempo de leitura, não persistido.

## Comercial e cobranças

- `features/customers`: cadastro, totais por cliente e histórico de cobranças e
  transações.
- `features/invoices`: schemas, services transacionais, queries, formulário de
  itens e registro de pagamentos.
- O número da cobrança usa `Organization.invoiceSequence`, incrementado dentro da
  transação.
- Pagamentos usam `SELECT FOR UPDATE` por cobrança + `Serializable` para evitar
  overpayment concorrente.
- A chave de idempotência do pagamento é única por organização.
- Pagamento, transação de receita, atualização da cobrança e auditoria ocorrem
  na mesma transação de banco.

## Dashboard e relatórios

- `features/dashboard/period.ts` resolve períodos predefinidos e customizados.
- `getDashboardData` agrega transações pagas/pendentes, contas, categorias,
  clientes e cobranças em uma única leitura.
- Gráficos são Client Components com Recharts e recebem apenas dados
  serializáveis.
- O dashboard distingue realizado e previsto e lista atrasos de transações e
  cobranças.
- `/reports` reutiliza a mesma agregação para tabelas e exportações.
- `/api/reports/export` gera CSV autenticado e tenant-scoped.
- `/reports/print` é uma versão limpa para impressão/PDF do navegador.

## Assinaturas e planos

- `features/subscriptions/plans` centraliza limites Free/Pro.
- `features/subscriptions/services` resolve plano, uso e valida limites no
  servidor antes de criar membros, clientes e transações.
- `features/subscriptions/actions` cria Checkout e Billing Portal do Stripe.
- O Checkout apenas redireciona; a liberação do Pro depende do webhook.
- `/api/webhooks/stripe` valida assinatura com corpo bruto, registra
  `ProcessedWebhookEvent` e sincroniza a assinatura de forma idempotente.
- `stripe-sync` mapeia status do Stripe para o enum interno e atualiza
  plano, preço, período e cancelamento.
- Relatórios avançados e PDF consultam o plano no servidor.

## Fluxo de uma operação privada

1. Server Action recebe o comando.
2. Zod valida o formato.
3. `auth()` obtém a sessão.
4. Serviço resolve a organização ativa e o membership.
5. RBAC valida a permissão.
6. Service executa a regra de negócio e a transação Prisma.
7. Audit log registra a ação crítica.
8. UI recebe um DTO serializável.

## Documentos relacionados

- [Banco de dados](database.md)
- [Segurança](security.md)
- [ADRs](adr/)
