# Testes

## Pirâmide adotada

| Camada     | Ferramenta          | Foco                                                         |
| ---------- | ------------------- | ------------------------------------------------------------ |
| Unitário   | Vitest              | Regras financeiras, validações, permissões, limites de plano |
| Componente | Testing Library     | Formulários, estados, tabelas, modais                        |
| Integração | Vitest + PostgreSQL | Services, transações ACID, isolamento multi-tenant           |
| E2E        | Playwright          | Fluxos completos do usuário                                  |

## Comandos

```bash
npm test
npm run test:watch
npm run test:coverage
npx playwright install chromium
npm run test:e2e
```

## O que já está coberto

**Fase 1**

- Formatação monetária BRL a partir de `number` e de string decimal.
- Proteção contra deslocamento de fuso em datas civis.
- Formatação de datas curta e longa.
- Renderização do componente de marca.
- Landing page e login (E2E).

**Fase 2**

- Hash bcrypt, verificação de senha, salts únicos e hash inválido.
- Normalização de slug, acentos, pontuação e limite de tamanho.
- Matriz RBAC de `OWNER`, `ADMIN` e `MEMBER`.
- Schemas de cadastro, login e reset (senha fraca, confirmação, e-mail).
- Login com a conta demo, cadastro, onboarding e criação de organização (E2E).
- Fluxos manuais validados: convite/aceite, verificação de e-mail, reset de
  senha e revogação de sessão antiga via `tokenVersion`.

## Requisitos dos testes E2E

Os testes de autenticação precisam de banco migrado e seed:

```bash
npm run db:migrate
npm run db:seed
```

Quando `/api/health` responde `503`, os testes E2E de autenticação são skipped.

## Casos críticos planejados

**Segurança**

- Usuário sem sessão não acessa dados privados.
- Usuário da organização A não acessa dados da B.
- Alterar `organizationId` na requisição não concede acesso.
- Conta/categoria de outra organização é rejeitada em uma transação.
- `MEMBER` não executa operação exclusiva de `OWNER`.
- Webhook com assinatura inválida não altera dados.
- Webhook duplicado não duplica processamento.
- Pagamentos concorrentes não ultrapassam o saldo devido.

**Financeiro**

- Saldo = saldo inicial + receitas realizadas − despesas realizadas.
- Lançamento pendente não altera o saldo realizado.
- Pagamento parcial atualiza saldo restante e status.
- Cobrança vira `PAID` apenas quando o total é alcançado.
- Cancelamento preserva histórico e não duplica estorno.

**Planos**

- Limite de transações do Free é validado no servidor.
- Upgrade só libera recursos após evento Stripe processado.

## Estrutura

```text
tests/
├── setup.ts
├── unit/
│   ├── lib/
│   └── components/
├── integration/
└── e2e/
```

Testes de integração com banco usarão um banco separado (`finora_test`) e
`prisma migrate deploy` antes da suíte. A configuração será adicionada junto com
o primeiro service transacional da Fase 3.
