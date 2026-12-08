# Finora --- Planejamento Técnico do SaaS

> **Documento de especificação para implementação com OpenCode**\
> Versão: 1.0\
> Status: Planejamento inicial\
> Idioma: Português (Brasil)\
> Produto: SaaS de gestão financeira para pequenas empresas e
> prestadores de serviços

---

## 1. Visão do produto

O **Finora** será uma plataforma SaaS de gestão financeira para pequenas
empresas e prestadores de serviços. O objetivo é centralizar o controle
de receitas, despesas, contas financeiras, clientes, cobranças e
relatórios em uma aplicação web.

O produto deverá ser construído como um sistema real, com foco em:

- Segurança e isolamento dos dados de cada empresa.
- Regras financeiras consistentes e rastreáveis.
- Arquitetura modular e evolutiva.
- Experiência de uso simples e responsiva.
- Qualidade de código, testes e documentação.
- Integração com Stripe para monetização do próprio SaaS.

### 1.1 Público-alvo

- Pequenas empresas.
- Agências digitais.
- Profissionais autônomos.
- Prestadores de serviços.
- Pequenos negócios que precisam acompanhar receitas, despesas e
  cobranças.

### 1.2 Objetivos do projeto

1.  Construir uma aplicação Full Stack com Next.js e TypeScript.
2.  Demonstrar domínio de arquitetura, banco de dados, autenticação e
    autorização.
3.  Implementar um modelo multi-tenant seguro.
4.  Desenvolver módulos financeiros com regras de negócio claras.
5.  Integrar serviços externos, especialmente Stripe e e-mail.
6.  Disponibilizar uma demonstração pública com dados fictícios.

### 1.3 Fora do escopo inicial

Para controlar a complexidade, não fazem parte da primeira entrega:

- Integração bancária via Open Finance.
- Emissão fiscal de NF-e/NFS-e.
- Contabilidade oficial ou apuração tributária.
- Conciliação bancária automática.
- Aplicativos nativos para iOS e Android.
- Processamento de pagamentos dos clientes das empresas via Stripe.
- Integrações com ERPs externos.

Esses itens poderão ser avaliados em versões futuras.

---

## 2. Stack tecnológica

A stack inicial definida é:

Camada Tecnologia Uso

---

Framework Next.js com App Router Aplicação web Full Stack
Linguagem TypeScript Tipagem estática
Estilização Tailwind CSS Estilos
Componentes shadcn/ui Componentes acessíveis e reutilizáveis
Banco de dados PostgreSQL Persistência relacional
ORM Prisma Schema, migrations e consultas
Autenticação Auth.js Login e sessões
Validação Zod Validação de entradas
Formulários React Hook Form Formulários client-side
Gráficos Recharts Visualizações financeiras
Pagamentos SaaS Stripe Checkout e assinaturas
E-mail Resend Convites e notificações
Testes unitários Vitest Testes de lógica
Testes de componentes Testing Library Testes de UI
Testes E2E Playwright Fluxos completos
Deploy Vercel ou plataforma compatível Hospedagem da aplicação

### 2.1 Diretrizes de dependências

- Utilizar versões estáveis e compatíveis entre si.
- Fixar versões no lockfile.
- Consultar a documentação correspondente à versão efetivamente
  instalada.
- Não misturar exemplos de versões diferentes do Prisma ou Auth.js.
- Evitar dependências adicionais sem necessidade concreta.
- Não adicionar bibliotecas de estado global se React/Next.js e os
  recursos existentes forem suficientes.

### 2.2 Variáveis de ambiente

Criar `.env.example` sem credenciais reais. A lista inicial esperada:

```env
DATABASE_URL=
AUTH_SECRET=
AUTH_URL=

# OAuth opcional
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=

# E-mail
RESEND_API_KEY=
EMAIL_FROM=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=

# Aplicação
NEXT_PUBLIC_APP_URL=
```

Validar variáveis de ambiente no startup ou em um módulo central. Nunca
expor segredos em variáveis `NEXT_PUBLIC_*`.

---

## 3. Arquitetura

### 3.1 Estilo arquitetural

Adotar **Modular Monolith**, organizado por domínio/feature.

A aplicação será um único projeto Next.js, com módulos internos bem
delimitados. Não criar microsserviços nesta fase.

Benefícios esperados:

- Menor complexidade operacional.
- Deploy simplificado.
- Separação clara de responsabilidades.
- Facilidade para testar regras de negócio.
- Possibilidade de extrair serviços no futuro, caso exista necessidade
  real.

### 3.2 Camadas lógicas

1.  **Presentation:** páginas, layouts e componentes React.
2.  **Application:** Server Actions, Route Handlers e orquestração de
    casos de uso.
3.  **Domain:** regras de negócio, políticas, validações e serviços.
4.  **Infrastructure:** Prisma, PostgreSQL, Auth.js, Stripe e e-mail.

Essas camadas são uma divisão de responsabilidades dentro do mesmo
projeto, não aplicações independentes.

### 3.3 Estrutura de diretórios proposta

```text
finora/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── public/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   ├── forgot-password/
│   │   │   └── reset-password/
│   │   ├── (dashboard)/
│   │   │   ├── dashboard/
│   │   │   ├── transactions/
│   │   │   ├── accounts/
│   │   │   ├── categories/
│   │   │   ├── customers/
│   │   │   ├── invoices/
│   │   │   ├── reports/
│   │   │   └── settings/
│   │   ├── api/
│   │   │   └── webhooks/
│   │   │       └── stripe/
│   │   │           └── route.ts
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   └── shared/
│   ├── features/
│   │   ├── auth/
│   │   ├── organizations/
│   │   ├── dashboard/
│   │   ├── transactions/
│   │   ├── accounts/
│   │   ├── categories/
│   │   ├── customers/
│   │   ├── invoices/
│   │   ├── reports/
│   │   ├── subscriptions/
│   │   └── audit/
│   ├── server/
│   │   ├── auth/
│   │   ├── database/
│   │   ├── permissions/
│   │   └── services/
│   ├── lib/
│   │   ├── prisma.ts
│   │   ├── stripe.ts
│   │   ├── email.ts
│   │   └── utils.ts
│   ├── config/
│   ├── types/
│   └── middleware.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
├── package.json
└── tsconfig.json
```

A estrutura poderá ser ajustada durante a implementação, desde que as
responsabilidades permaneçam claras.

### 3.4 Organização interna de uma feature

Exemplo:

```text
features/transactions/
├── components/
├── actions/
├── services/
├── repositories/
├── schemas/
└── types/
```

Responsabilidades:

- `components/`: componentes específicos do domínio.
- `actions/`: Server Actions que recebem e validam comandos da
  interface.
- `services/`: regras de negócio e casos de uso.
- `repositories/`: consultas e persistência quando a abstração trouxer
  benefício.
- `schemas/`: schemas Zod.
- `types/`: tipos específicos do domínio.

Não criar abstrações vazias ou repositories artificiais. Consultas
simples podem usar Prisma diretamente em um serviço, desde que o acesso
ao banco permaneça no servidor.

### 3.5 Regras de dependência

- Componentes não acessam Prisma diretamente.
- Componentes Client não importam módulos server-only.
- Server Actions validam entrada, autenticação, organização e
  permissão.
- Services concentram regras de negócio.
- Route Handlers são usados para integrações HTTP externas, como
  webhooks.
- Dados retornados ao cliente devem ser serializáveis e não conter
  segredos.
- Toda função sensível deve validar autorização no servidor,
  independentemente da proteção visual das rotas.

---

## 4. Multi-tenancy e isolamento

### 4.1 Estratégia

Utilizar **Shared Database + Shared Schema + `organizationId`**.

Todas as empresas compartilham a mesma instância e schema PostgreSQL,
mas os registros empresariais são associados a uma organização.

Exemplo:

- Organização A acessa somente registros vinculados à A.
- Organização B acessa somente registros vinculados à B.
- Um usuário pode pertencer a mais de uma organização, com papel
  diferente em cada uma.

### 4.2 Regra obrigatória

O `organizationId` enviado pelo frontend nunca é prova de autorização.

O servidor deve:

1.  Obter a sessão autenticada.
2.  Determinar a organização ativa.
3.  Consultar a associação do usuário com essa organização.
4.  Validar o papel/permissão necessária.
5.  Executar a operação sempre filtrando pelo `organizationId`
    autorizado.

### 4.3 Integridade referencial

Além da autorização na aplicação, usar chaves estrangeiras compostas
quando necessário para impedir que um registro de uma organização
referencie recursos de outra.

Exemplo conceitual:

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

  financialAccount FinancialAccount @relation(
    fields: [organizationId, financialAccountId],
    references: [organizationId, id]
  )
}
```

Aplicar o mesmo princípio a categorias, clientes, cobranças e demais
relações tenant-scoped.

### 4.4 Row-Level Security

Avaliar PostgreSQL Row-Level Security como camada adicional de defesa,
especialmente se houver acesso ao banco por outros processos. Se
implementada, configurar corretamente o contexto por transação/conexão e
testar pooling. RLS não substitui autorização na aplicação.

---

## 5. Modelagem de dados

### 5.1 Convenções

---

Item Convenção

---

Primary keys UUID

Models Prisma PascalCase

Campos camelCase

Tabelas PostgreSQL snake_case via `@@map`

Datas `DateTime`/timestamp com política
de timezone definida

Dinheiro `Decimal`, nunca float

Timestamps `createdAt` e `updatedAt`

Multi-tenancy `organizationId`

Exclusão Cancelamento/arquivamento quando
houver histórico financeiro
-----------------------------------------------------------------------

### 5.2 Entidades

#### Identidade e autenticação

- `User`: usuário da aplicação.
- `Account`: conta OAuth do Auth.js.
- `Session`: sessão persistida, caso seja adotada estratégia database.
- `VerificationToken`: tokens de verificação conforme adapter.
- Tokens próprios e de recuperação devem ser armazenados com hash,
  expiração e uso único.

#### Organização

- `Organization`: empresa/tenant.
- `Membership`: associação entre usuário e organização, com papel.

#### Financeiro

- `FinancialAccount`: conta bancária, caixa ou outra conta financeira.
- `Category`: categoria de receita ou despesa, padrão ou
  personalizada.
- `Transaction`: lançamento financeiro.
- Opcional em evolução: `Transfer` para transferências entre contas,
  evitando tratá-las como receita ou despesa.

#### Comercial

- `Customer`: cliente da empresa.
- `Invoice`: cobrança.
- `InvoiceItem`: itens da cobrança.
- `Payment`: pagamentos recebidos, permitindo pagamentos parciais.

#### SaaS e auditoria

- `Subscription`: assinatura da organização no Finora.
- `AuditLog`: histórico de ações relevantes.
- `ProcessedWebhookEvent`: controle de idempotência de eventos
  externos, especialmente Stripe.
- Opcional: `SubscriptionEvent` para histórico de eventos/alterações
  da assinatura.

### 5.3 Relacionamentos principais

- User N:N Organization por Membership.
- Organization 1:N Customer.
- Organization 1:N FinancialAccount.
- Organization 1:N Category.
- Organization 1:N Transaction.
- Organization 1:N Invoice.
- Customer 1:N Invoice.
- FinancialAccount 1:N Transaction.
- Category 1:N Transaction.
- Invoice 1:N InvoiceItem.
- Invoice 1:N Payment.
- Organization 1:0..1 Subscription (registro principal de assinatura).
- Organization 1:N AuditLog.
- User 1:N AuditLog.

Todas as relações entre entidades de uma organização devem preservar a
consistência do `organizationId`.

### 5.4 User

Campos principais:

- `id`
- `name`
- `email` (único)
- `emailVerified`
- `image`
- `passwordHash` (opcional, se login com credenciais for implementado)
- `createdAt`
- `updatedAt`

Nunca armazenar senha em texto puro. Usar algoritmo apropriado para hash
de senha, como Argon2id ou bcrypt com configuração adequada.

### 5.5 Organization

Campos principais:

- `id`
- `name`
- `slug` (único)
- `document` (opcional)
- `email` (opcional)
- `phone` (opcional)
- `createdAt`
- `updatedAt`

### 5.6 Membership

Campos principais:

- `id`
- `userId`
- `organizationId`
- `role`
- `createdAt`

Restrição única: `[userId, organizationId]`.

Papéis iniciais:

```prisma
enum OrganizationRole {
  OWNER
  ADMIN
  MEMBER
}
```

### 5.7 FinancialAccount

Representa conta corrente, poupança, caixa, investimento ou outra conta.

Campos principais:

- `id`
- `organizationId`
- `name`
- `type`
- `initialBalance`
- `currency` (BRL inicialmente)
- `isActive`
- `createdAt`
- `updatedAt`

Tipos:

```prisma
enum FinancialAccountType {
  CHECKING
  SAVINGS
  CASH
  INVESTMENT
  OTHER
}
```

O saldo não deve ser a única fonte da verdade. Deve ser possível
conciliá-lo com saldo inicial e movimentações contabilizadas. Se houver
saldo materializado para performance, ele precisa ser atualizado
transacionalmente e reconciliável.

### 5.8 Category

Campos principais:

- `id`
- `organizationId` (nulo para categorias globais, se essa estratégia
  for adotada)
- `name`
- `type`
- `color`
- `isDefault`
- `isActive`
- `createdAt`
- `updatedAt`

Tipos:

```prisma
enum CategoryType {
  INCOME
  EXPENSE
}
```

Impedir que uma transação de receita use categoria de despesa, e
vice-versa, na camada de domínio.

### 5.9 Transaction

Representa lançamento de receita ou despesa.

Campos principais:

- `id`
- `organizationId`
- `financialAccountId`
- `categoryId` (opcional)
- `customerId` (opcional)
- `description`
- `amount` (`Decimal(19,2)` como convenção inicial)
- `type`
- `status`
- `transactionDate`
- `dueDate` (opcional)
- `paidAt` (opcional)
- `createdById`
- `createdAt`
- `updatedAt`
- `cancelledAt` (opcional)
- `cancellationReason` (opcional)

Tipos:

```prisma
enum TransactionType {
  INCOME
  EXPENSE
}
```

Status persistidos sugeridos:

```prisma
enum TransactionStatus {
  PENDING
  PAID
  CANCELLED
}
```

`OVERDUE` deve ser derivado quando `status == PENDING` e `dueDate`
estiver no passado, considerando timezone/regra de negócio. Evitar
persistir estado derivado sem processo confiável de atualização.

Regras:

- Valores devem ser positivos; o tipo determina entrada ou saída.
- Não usar `number` de JavaScript para cálculos monetários sem
  biblioteca/estratégia decimal.
- Transações pagas não devem ser apagadas fisicamente.
- Cancelamentos e estornos precisam preservar histórico.
- A contabilização deve ser consistente e idempotente.

### 5.10 Customer

Campos principais:

- `id`
- `organizationId`
- `name`
- `email`
- `phone`
- `document`
- campos de endereço
- `notes`
- `createdAt`
- `updatedAt`
- `archivedAt` (opcional)

CPF/CNPJ deve ser validado quando informado. Proteger dados pessoais e
coletar somente o necessário.

### 5.11 Invoice

Representa cobrança emitida pela empresa para um cliente.

Campos principais:

- `id`
- `organizationId`
- `customerId`
- `number`
- `description`
- `subtotal`
- `discount`
- `total`
- `status`
- `issueDate`
- `dueDate`
- `paidAt`
- `createdAt`
- `updatedAt`

Status:

```prisma
enum InvoiceStatus {
  DRAFT
  PENDING
  PARTIALLY_PAID
  PAID
  OVERDUE
  CANCELLED
}
```

O status de atraso pode ser derivado de vencimento e saldo pendente, ou
atualizado por processo agendado. Escolher uma estratégia única e
documentá-la.

### 5.12 InvoiceItem

Campos principais:

- `id`
- `invoiceId`
- `description`
- `quantity`
- `unitPrice`
- `total`

Preservar descrição e preço no item como snapshot, mesmo que o
serviço/produto de origem seja alterado posteriormente.

### 5.13 Payment

Representa pagamento associado a uma cobrança.

Campos principais:

- `id`
- `organizationId`
- `invoiceId`
- `financialAccountId` (quando aplicável)
- `amount`
- `paidAt`
- `method`
- `reference`
- `createdById`
- `createdAt`

Permitir múltiplos pagamentos para uma cobrança. O total pago não pode
ultrapassar o saldo devido, salvo regra explícita para
crédito/adiantamento.

Ao confirmar pagamento, registrar Payment, atualizar a cobrança e
registrar a Transaction correspondente dentro de uma transação de banco.
Garantir idempotência para impedir receita duplicada.

### 5.14 Subscription

Representa a assinatura do próprio cliente com o Finora.

Campos principais:

- `id`
- `organizationId` (único para assinatura principal)
- `stripeCustomerId`
- `stripeSubscriptionId`
- `stripePriceId`
- `status`
- `currentPeriodStart`
- `currentPeriodEnd`
- `cancelAtPeriodEnd`
- `createdAt`
- `updatedAt`

Usar enum interno para status, mapeando explicitamente os estados
recebidos do Stripe. Não assumir que todos os eventos chegam em ordem.

### 5.15 AuditLog

Campos principais:

- `id`
- `organizationId`
- `userId` (opcional para eventos de sistema)
- `action`
- `entity`
- `entityId`
- `metadata` (JSON)
- `createdAt`

Registrar operações críticas, como criação/cancelamento de transação,
alterações de membros e mudanças de assinatura. Evitar armazenar
segredos, senhas ou dados pessoais desnecessários no metadata.

### 5.16 ProcessedWebhookEvent

Campos principais:

- `id`
- `provider`
- `externalEventId` (único por provider)
- `eventType`
- `processedAt`
- `status`
- `errorMessage` (sem dados sensíveis)

Usar para processamento idempotente de webhooks. A gravação do evento e
a atualização do estado de negócio devem ser coordenadas de forma
segura.

---

## 6. Regras financeiras essenciais

### 6.1 Valores monetários

- PostgreSQL `DECIMAL/NUMERIC`, não `FLOAT`.
- Definir escala e precisão de forma consistente.
- Utilizar `Prisma.Decimal` ou biblioteca decimal adequada nos
  cálculos.
- Serializar valores para o frontend como string ou formato explícito.
- Nunca somar valores monetários com precisão binária de `number` sem
  estratégia controlada.

### 6.2 Datas e timezone

- Definir política de armazenamento em UTC para instantes.
- Manter timezone da organização ou preferência regional para
  apresentação e regras de vencimento.
- Tratar datas de vencimento como datas civis quando fizer sentido,
  evitando deslocamentos causados por conversão de timezone.
- Testar limites de dia/mês e horário de verão quando aplicável.

### 6.3 Receita e despesa

- Receita aumenta o saldo da conta quando efetivamente recebida.
- Despesa reduz o saldo da conta quando efetivamente paga.
- Lançamentos pendentes não alteram saldo realizado.
- Cancelamentos não devem apagar histórico.
- Dashboard deve distinguir fluxo realizado e valores previstos.

### 6.4 Cobranças e pagamentos

- Uma cobrança pode ter vários pagamentos.
- Pagamento parcial atualiza o total pago e o saldo restante.
- A cobrança fica `PAID` quando o total recebido alcançar o total
  devido.
- Cada pagamento confirmado deve gerar exatamente uma movimentação
  financeira correspondente.
- Usar transações ACID e chave de idempotência.

### 6.5 Transferências entre contas

Planejar entidade/fluxo específico de transferência. Uma transferência
entre contas da mesma organização não é receita nem despesa consolidada.
Deve gerar saídas/entradas vinculadas ou um registro de transferência
com consistência atômica.

---

## 7. Autenticação com Auth.js

### 7.1 Estratégia

Adotar Auth.js com Prisma Adapter.

Avaliar e fixar a estratégia de sessão compatível com a versão
escolhida. A proposta inicial é database sessions, permitindo revogação
e controle centralizado.

### 7.2 Funcionalidades

- Cadastro com e-mail e senha.
- Login.
- Logout.
- Recuperação de senha.
- Verificação de e-mail.
- Login Google opcional.
- Convite de membros.
- Gerenciamento/revogação de sessões.

Auth.js não implementa automaticamente todos os fluxos de cadastro,
recuperação e convite. Desenvolver serviços próprios para esses fluxos,
com tokens de uso único, expiração e armazenamento seguro
(preferencialmente hash do token).

### 7.3 Segurança de autenticação

- Hash seguro de senha.
- Rate limiting em login e recuperação.
- Mensagens que não revelem se um e-mail está cadastrado.
- Tokens com expiração e uso único.
- Cookies seguros, HttpOnly e SameSite conforme necessidade.
- Segredos somente no servidor.
- Revogação de sessões quando necessário.

---

## 8. Autorização RBAC

Papéis iniciais:

Permissão Owner Admin Member

---

Visualizar dashboard Sim Sim Sim
Visualizar transações Sim Sim Sim
Criar transações Sim Sim Sim
Editar transações Sim Sim Sim
Cancelar transações Sim Sim Não
Gerenciar clientes Sim Sim Sim
Convidar membros Sim Sim Não
Alterar papéis Sim Não Não
Gerenciar assinatura Sim Não Não
Excluir organização Sim Não Não

Permissões deverão ser verificadas no servidor em cada operação. Ocultar
botões na interface não é autorização.

Criar um serviço central de autorização, com permissões explícitas, por
exemplo:

- `transactions:read`
- `transactions:create`
- `transactions:update`
- `transactions:cancel`
- `customers:manage`
- `members:invite`
- `members:manage`
- `billing:manage`

Validar também se o usuário pertence à organização ativa.

---

## 9. Módulos e funcionalidades

### 9.1 Autenticação e organizações

- Cadastro e login.
- Verificação de e-mail.
- Recuperação de senha.
- Criação de organização.
- Edição dos dados da empresa.
- Seleção de organização ativa.
- Convite de membros.
- Gerenciamento de papéis.
- Suspensão/arquivamento controlado da organização.

### 9.2 Dashboard

Cards:

- Saldo atual.
- Receitas realizadas.
- Despesas realizadas.
- Resultado do período.
- Contas a pagar.
- Contas a receber.

Gráficos:

- Receitas versus despesas.
- Evolução mensal.
- Despesas por categoria.
- Receitas por cliente.

Outros elementos:

- Últimas transações.
- Próximos vencimentos.
- Cobranças atrasadas.
- Filtros de período: 7 dias, 30 dias, 3 meses, 6 meses e intervalo
  personalizado.

Distinguir claramente valores realizados de valores previstos.

### 9.3 Contas financeiras

- Criar/editar conta.
- Definir saldo inicial.
- Tipo e moeda.
- Ativar/arquivar conta.
- Consultar movimentações.
- Exibir saldo conciliável.

### 9.4 Categorias

- Categorias padrão.
- Categorias personalizadas.
- Separação entre receitas e despesas.
- Cor/ícone opcional.
- Arquivamento.
- Impedir associação de categoria incompatível com tipo da transação.

### 9.5 Transações

- Criar receita.
- Criar despesa.
- Editar lançamento.
- Marcar como pago.
- Cancelar/estornar conforme regra.
- Filtros por período, tipo, status, conta e categoria.
- Busca por descrição.
- Paginação.
- Exportação CSV.

### 9.6 Clientes

- Cadastro e edição.
- Dados de contato.
- CPF/CNPJ opcional.
- Endereço.
- Histórico de cobranças.
- Histórico financeiro.
- Total faturado.
- Arquivamento.

### 9.7 Cobranças

- Criar cobrança.
- Associar cliente.
- Adicionar itens.
- Definir vencimento.
- Aplicar desconto com regras explícitas.
- Registrar pagamentos totais/parciais.
- Cancelar cobrança.
- Consultar histórico.
- Identificar atrasos.
- Gerar documento/recibo em evolução futura.

### 9.8 Relatórios

- Receitas por período.
- Despesas por período.
- Resultado financeiro.
- Fluxo de caixa realizado e previsto.
- Despesas por categoria.
- Receitas por cliente.
- Exportação CSV.
- Exportação PDF.

### 9.9 Assinaturas

Planos ilustrativos:

Recurso Free Pro

---

Usuários 1 5
Clientes 20 Ilimitados
Transações 100/mês Ilimitadas
Relatórios Básicos Avançados
Exportação PDF Não Sim

Os limites são configuráveis e não devem ficar espalhados pelo código.
Criar uma camada central de entitlement/plan limits.

Stripe será usado para cobrar a assinatura do Finora. Não confundir isso
com receber pagamentos dos clientes das empresas.

Funcionalidades:

- Seleção de plano.
- Stripe Checkout.
- Portal de gerenciamento, se aplicável.
- Upgrade/downgrade.
- Cancelamento.
- Webhooks.
- Sincronização de status.
- Controle de limites por plano.

Não liberar recursos pagos apenas com base no redirecionamento de
sucesso do Checkout. A confirmação deve vir de eventos Stripe
verificados e processados de forma idempotente.

---

## 10. Fluxos de negócio

### 10.1 Criar transação

1.  Usuário preenche formulário.
2.  React Hook Form gerencia a interface.
3.  Server Action recebe os dados.
4.  Zod valida a entrada.
5.  Servidor valida sessão.
6.  Servidor resolve organização e membership.
7.  Servidor valida permissão.
8.  Service valida regras de negócio.
9.  Prisma persiste no PostgreSQL.
10. Interface recebe resposta segura e atualiza os dados.

### 10.2 Confirmar pagamento de cobrança

1.  Validar cobrança e organização.
2.  Validar valor e saldo restante.
3.  Registrar Payment.
4.  Registrar Transaction correspondente.
5.  Atualizar estado da Invoice.
6.  Atualizar saldo materializado, se adotado.
7.  Registrar AuditLog.
8.  Confirmar todas as alterações em transação de banco.

Garantir idempotência para que uma repetição não duplique o pagamento ou
a receita.

### 10.3 Webhook Stripe

1.  Receber requisição no Route Handler.
2.  Validar assinatura usando o corpo bruto da requisição.
3.  Identificar evento externo.
4.  Verificar se já foi processado.
5.  Processar evento e atualizar assinatura.
6.  Registrar evento processado.
7.  Responder com status apropriado.

Considerar reentrega, eventos fora de ordem e falhas temporárias. Não
confiar na ordem de chegada dos webhooks.

---

## 11. Segurança

Requisitos obrigatórios:

- Verificação de autenticação e autorização no servidor.
- Isolamento por organização em todas as consultas tenant-scoped.
- Chaves estrangeiras compostas onde aplicável.
- Validação Zod de entradas.
- Rate limiting em endpoints sensíveis.
- Proteção contra enumeração de contas.
- Segredos somente em variáveis server-side.
- Verificação de assinatura dos webhooks.
- Idempotência em operações financeiras e webhooks.
- Logs sem credenciais ou dados sensíveis.
- Política de backup e recuperação.
- Auditoria de operações críticas.
- Proteção de dados pessoais conforme LGPD.
- Testes explícitos contra acesso cruzado entre organizações.

Não implementar criptografia própria. Usar serviços e bibliotecas
consolidados, com gestão adequada de segredos.

---

## 12. Performance e banco de dados

### 12.1 Índices iniciais

Tabela Índice

---

User `email` UNIQUE
Organization `slug` UNIQUE
Membership `[userId, organizationId]` UNIQUE
Membership `[organizationId, role]`
Customer `[organizationId, name]`
Transaction `[organizationId, transactionDate]`
Transaction `[organizationId, status]`
Transaction `[organizationId, categoryId]`
Invoice `[organizationId, dueDate]`
Invoice `[organizationId, status]`
AuditLog `[organizationId, createdAt]`

Revisar índices com consultas reais e `EXPLAIN ANALYZE`. Evitar
indexação excessiva.

### 12.2 Consultas

- Paginar listas.
- Selecionar somente campos necessários.
- Evitar N+1.
- Aplicar filtros no banco.
- Agregar dados financeiros no PostgreSQL quando adequado.
- Usar cache com cuidado, sempre considerando organização e permissões
  na chave.
- Não armazenar dados financeiros privados em cache compartilhado sem
  isolamento.

### 12.3 Transações de banco

Usar transações ACID para operações que atualizam múltiplas entidades
relacionadas. Definir estratégia de concorrência para pagamentos e
atualizações de saldo, evitando condições de corrida.

---

## 13. Testes

### 13.1 Vitest

Testar:

- Cálculos financeiros.
- Validações.
- Regras de vencimento.
- Cálculo de saldo.
- Regras de pagamento parcial.
- Permissões RBAC.
- Limites dos planos.

### 13.2 Testing Library

Testar:

- Formulários.
- Mensagens de validação.
- Estados de carregamento.
- Tabelas e filtros.
- Modais e diálogos.

### 13.3 Playwright

Fluxos E2E:

- Cadastro e login.
- Criação de organização.
- Convite de membro.
- Criação de conta financeira.
- Criação e pagamento de transação.
- Cadastro de cliente.
- Criação e pagamento parcial de cobrança.
- Consulta de relatório.
- Fluxo de assinatura em ambiente de teste.

### 13.4 Testes críticos de segurança

- Usuário sem sessão não acessa dados privados.
- Usuário de organização A não acessa dados da B.
- Alterar `organizationId` no request não concede acesso.
- Relacionamento com conta/categoria de outra organização é rejeitado.
- Member não executa operação exclusiva de Owner.
- Webhook com assinatura inválida não altera dados.
- Webhook duplicado não duplica processamento.
- Pagamento concorrente não ultrapassa indevidamente o saldo devido.

---

## 14. UX/UI e experiência do usuário

Direção visual:

- Interface SaaS moderna e profissional.
- Layout responsivo.
- Sidebar para navegação principal.
- Dashboard com cards e gráficos.
- Tabelas com filtros, paginação e estados vazios.
- Formulários com validação clara.
- Feedback de sucesso e erro.
- Estados de loading e skeleton.
- Confirmação para ações destrutivas.
- Acessibilidade por teclado e leitores de tela.

Idioma inicial: pt-BR. Moeda inicial: BRL. Preparar formatação por
`Intl.NumberFormat`, sem espalhar strings de moeda pela aplicação.

Rotas sugeridas:

```text
/
 /login
 /register
 /forgot-password
 /reset-password

/dashboard
/transactions
/transactions/new
/transactions/[id]
/accounts
/categories
/customers
/customers/[id]
/invoices
/invoices/new
/invoices/[id]
/reports
/settings
/settings/organization
/settings/members
/settings/billing
```

---

## 15. Roadmap de implementação

O escopo é completo, mas a entrega será incremental.

### Fase 1 --- Fundação

- [ ] Criar projeto Next.js com TypeScript.
- [ ] Configurar Tailwind CSS e shadcn/ui.
- [ ] Configurar ESLint e formatação.
- [ ] Configurar PostgreSQL.
- [ ] Configurar Prisma.
- [ ] Criar módulo de variáveis de ambiente.
- [ ] Criar cliente Prisma singleton.
- [ ] Configurar estrutura de diretórios.
- [ ] Configurar Vitest e Playwright.
- [ ] Criar documentação inicial.

**Critério de conclusão:** aplicação executa localmente, conecta ao
banco e possui estrutura e ferramentas de qualidade configuradas.

### Fase 2 --- Banco e autenticação

- [ ] Completar schema Prisma.
- [ ] Configurar Prisma Adapter do Auth.js.
- [ ] Criar migrations.
- [ ] Implementar cadastro e login.
- [ ] Implementar verificação de e-mail.
- [ ] Implementar recuperação de senha.
- [ ] Criar organizações.
- [ ] Criar memberships.
- [ ] Implementar seleção de organização ativa.
- [ ] Implementar RBAC.
- [ ] Implementar isolamento multi-tenant.
- [ ] Criar seed de desenvolvimento.

**Critério de conclusão:** usuários autenticam, pertencem a organizações
e não conseguem acessar dados de outros tenants.

### Fase 3 --- Núcleo financeiro

- [ ] Contas financeiras.
- [ ] Categorias.
- [ ] Receitas.
- [ ] Despesas.
- [ ] Status e vencimentos.
- [ ] Cancelamento/estorno.
- [ ] Filtros e paginação.
- [ ] Auditoria.
- [ ] Testes de regras financeiras.

**Critério de conclusão:** empresa consegue registrar e consultar
movimentações com consistência.

### Fase 4 --- Clientes e cobranças

- [ ] Cadastro de clientes.
- [ ] Histórico do cliente.
- [ ] Criação de cobranças.
- [ ] Itens de cobrança.
- [ ] Pagamento integral.
- [ ] Pagamento parcial.
- [ ] Registro de transação ao confirmar pagamento.
- [ ] Tratamento de duplicidade.
- [ ] Testes de concorrência e integridade.

**Critério de conclusão:** cobrança e recebimento funcionam sem
duplicidade financeira.

### Fase 5 --- Dashboard e relatórios

- [ ] Cards financeiros.
- [ ] Gráfico de receitas e despesas.
- [ ] Evolução mensal.
- [ ] Despesas por categoria.
- [ ] Receitas por cliente.
- [ ] Contas pendentes.
- [ ] Filtros por período.
- [ ] Exportação CSV.
- [ ] Exportação PDF.

**Critério de conclusão:** indicadores correspondem aos registros
financeiros e distinguem realizado de previsto.

### Fase 6 --- Stripe e planos

- [ ] Definir produtos e preços no Stripe.
- [ ] Criar Checkout.
- [ ] Criar fluxo de retorno.
- [ ] Implementar webhook verificado.
- [ ] Implementar idempotência.
- [ ] Sincronizar assinatura.
- [ ] Criar camada de limites/entitlements.
- [ ] Implementar cancelamento e mudança de plano.
- [ ] Testar com Stripe em ambiente de teste.

**Critério de conclusão:** status de assinatura e permissões de plano
são atualizados por eventos confiáveis.

### Fase 7 --- Qualidade e lançamento

- [ ] Revisão de segurança.
- [ ] Testes E2E dos fluxos críticos.
- [ ] Testes de isolamento multi-tenant.
- [ ] Tratamento de erros.
- [ ] Logs e monitoramento.
- [ ] Backup e plano de recuperação.
- [ ] Deploy.
- [ ] Configuração de domínio.
- [ ] README completo.
- [ ] Dados de demonstração fictícios.
- [ ] Conta demo com permissões controladas.
- [ ] Capturas de tela para portfólio.

---

## 16. Critérios de aceite gerais

O projeto só deve ser considerado pronto para demonstração quando:

1.  Um usuário consegue criar conta e autenticar.
2.  Um usuário consegue criar ou acessar uma organização.
3.  Uma organização pode ter vários membros com papéis diferentes.
4.  Um usuário pode participar de mais de uma organização.
5.  Dados de organizações diferentes estão isolados.
6.  Receitas e despesas podem ser registradas e consultadas.
7.  Saldos e indicadores são calculados corretamente.
8.  Clientes e cobranças podem ser gerenciados.
9.  Pagamentos parciais são suportados sem duplicidade.
10. Relatórios e exportações funcionam.
11. Assinaturas Stripe são sincronizadas por webhooks verificados.
12. Permissões e limites de plano são validados no servidor.
13. Os fluxos críticos possuem testes automatizados.
14. A documentação permite que outra pessoa execute o projeto
    localmente.

---

## 17. Documentação e decisões arquiteturais

Manter no repositório:

```text
docs/
├── architecture.md
├── database.md
├── security.md
├── business-rules.md
├── testing.md
└── adr/
    ├── 001-modular-monolith.md
    ├── 002-postgresql-prisma.md
    ├── 003-multi-tenancy.md
    ├── 004-authjs-sessions.md
    └── 005-money-and-decimals.md
```

ADRs (Architecture Decision Records) devem registrar contexto, decisão,
alternativas consideradas e consequências.

---

## 18. Orientações para o OpenCode

Use este documento como especificação principal do Finora.

### 18.1 Antes de implementar

1.  Leia este documento integralmente.
2.  Inspecione o repositório e identifique o que já existe.
3.  Não sobrescreva arquivos ou configurações sem inspecioná-los.
4.  Verifique versões atuais e compatibilidade das dependências pela
    documentação oficial.
5.  Apresente um plano de execução por etapas.
6.  Identifique decisões ainda abertas antes de criar estruturas
    irreversíveis.

### 18.2 Durante a implementação

- Implementar uma fase por vez.
- Não gerar toda a aplicação em uma única operação.
- Manter TypeScript em modo strict.
- Não usar `any` sem justificativa documentada.
- Validar entradas com Zod.
- Manter regras financeiras no servidor.
- Aplicar autenticação, autorização e filtro por organização em toda
  operação privada.
- Criar migrations versionadas.
- Não editar migrations já aplicadas; criar novas migrations para
  mudanças.
- Criar testes para regras de negócio e segurança.
- Não inventar APIs ou métodos de bibliotecas; consultar documentação
  da versão instalada.
- Não colocar segredos no código.
- Não utilizar dados reais de pessoas ou empresas nos seeds.
- Manter README e documentação atualizados.

### 18.3 Ao concluir cada fase

Apresentar:

1.  Resumo do que foi implementado.
2.  Arquivos criados ou modificados.
3.  Dependências adicionadas e justificativas.
4.  Migrations executadas.
5.  Testes executados e resultados.
6.  Pendências e riscos conhecidos.
7.  Como executar e validar localmente.
8.  Próxima etapa recomendada.

Não marcar uma tarefa como concluída se não tiver sido implementada e
validada.

### 18.4 Ordem inicial solicitada

Comece pela **Fase 1 --- Fundação**. Antes de escrever código,
inspecione o repositório e apresente um plano curto de mudanças. Após
aprovação ou conforme as permissões do ambiente, implemente somente a
fundação.

Não comece pelo dashboard. A prioridade é construir uma base técnica
segura e consistente.

---

## 19. Referências oficiais

- Next.js App Router: https://nextjs.org/docs/app
- Next.js Data Security:
  https://nextjs.org/docs/app/guides/data-security
- TypeScript: https://www.typescriptlang.org/docs/
- PostgreSQL: https://www.postgresql.org/docs/
- PostgreSQL Constraints:
  https://www.postgresql.org/docs/current/ddl-constraints.html
- Prisma ORM: https://www.prisma.io/docs/orm
- Auth.js: https://authjs.dev/
- Auth.js Prisma Adapter:
  https://authjs.dev/getting-started/adapters/prisma
- Tailwind CSS: https://tailwindcss.com/docs
- shadcn/ui: https://ui.shadcn.com/docs
- Zod: https://zod.dev/
- React Hook Form: https://react-hook-form.com/
- Stripe: https://docs.stripe.com/
- Vitest: https://vitest.dev/guide/
- Playwright: https://playwright.dev/docs/intro
- LGPD --- Lei nº 13.709/2018:
  https://www.planalto.gov.br/ccivil_03/\_ato2015-2018/2018/lei/l13709.htm

---

**Fim do documento --- Finora v1.0**
