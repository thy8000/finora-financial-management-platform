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
npm run test:integration
npm run test:all
npm run test:watch
npm run test:coverage
npx playwright install chromium
npm run test:e2e
```

`npm test` roda apenas `tests/unit`. Os testes de integração usam
`TEST_DATABASE_URL` quando definida e, caso contrário, `DATABASE_URL`; eles criam
e removem os próprios dados. Quando o banco não está disponível, a suíte de
integração é skipped.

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
- Validação e formatação de CPF/CNPJ.
- Matriz RBAC de `OWNER`, `ADMIN` e `MEMBER`.
- Schemas de cadastro, login e reset (senha fraca, confirmação, e-mail).
- Testes de integração contra PostgreSQL:
  - consultas isoladas por `organizationId`;
  - FK composta rejeitando conta de outro tenant;
  - fallback da organização ativa quando o cookie aponta para outro tenant;
  - organização arquivada ignorada na resolução.
- E2E:
  - login com a conta demo;
  - cadastro, onboarding e criação de organização;
  - cookie manipulado para outro tenant;
  - organização arquivada;
  - convite aceito;
  - convite reenviado, cancelado e auditado;
  - verificação de e-mail e banner removido;
  - reutilização de token de verificação bloqueada;
  - reset de senha e login com a nova senha;
  - remoção de membro;
  - transferência de propriedade;
  - encerramento de todas as sessões;
  - arquivamento da organização.

**Fase 3**

- Parse de valores em BRL para centavos e rejeição de formatos inválidos.
- Datas civis sem deslocamento de fuso e cálculo de atraso.
- Schemas de transação (valor, data, conta e status).
- Testes de integração do núcleo financeiro:
  - saldo só considera transações pagas;
  - pendente não altera o saldo realizado;
  - pagamento altera o saldo e o resumo;
  - cancelamento preserva histórico e remove o valor do saldo;
  - categoria incompatível é rejeitada;
  - conta de outro tenant é rejeitada.
- E2E:
  - criação de conta financeira;
  - criação de categoria;
  - criação, pagamento, cancelamento e filtro de transação.

**Fase 4**

- Schemas de cliente (CPF/CNPJ, UF, CEP), cobrança (itens, desconto, datas) e
  pagamento.
- Testes de integração de cobranças e pagamentos:
  - cálculo de itens, subtotal, desconto e total;
  - pagamento parcial e idempotência por chave;
  - conclusão do pagamento e bloqueio de excesso;
  - pagamentos concorrentes sem duplicar receita;
  - bloqueio de cancelamento com pagamentos;
  - cliente/conta de outro tenant rejeitados.
- E2E:
  - criação de cliente;
  - criação de cobrança com item e desconto;
  - pagamento parcial, pagamento total e histórico do cliente.

**Fase 5**

- Resolução de períodos (7/30/90/180 dias e customizado).
- Escaping e geração de CSV com BOM e separador `;`.
- Teste de integração do dashboard:
  - saldo, realizados, resultado, a pagar e a receber;
  - fluxo mensal realizado e previsto;
  - despesas por categoria e receitas por cliente;
  - transações e cobranças atrasadas.
- E2E:
  - cards, gráficos e filtro de período no dashboard;
  - relatórios, download CSV e abertura da versão de impressão/PDF.

**Fase 6**

- Limites e entitlements dos planos Free/Pro.
- Mapeamento de status Stripe e sincronização de assinatura.
- Teste de integração:
  - Free bloqueia membros, clientes e transações nos limites;
  - Pro libera os limites;
  - sincronização de assinatura ativa e cancelada.
- E2E:
  - conta demo em Pro com uso e comparativo de planos;
  - organização Free sem PDF e com CTA de upgrade.

**Fase 7**

- Rotas privadas redirecionam sem sessão.
- Exportação CSV retorna 401 sem autenticação.
- Headers de segurança e CSP presentes.
- Página 404 amigável.
- Revisão de segurança, deploy, backup e checklist de lançamento documentados.

## Requisitos dos testes E2E

Os testes E2E de autenticação e do núcleo financeiro precisam de banco migrado e
seed:

```bash
npm run db:migrate
npm run db:seed
```

Quando `/api/health` responde `503`, os testes E2E são skipped.

Cobertura atual: 87 testes unitários, 18 de integração e 27 E2E.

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
│   ├── features/
│   └── components/
├── integration/
│   ├── helpers/
│   └── multi-tenancy.test.ts
└── e2e/
    ├── helpers/
    ├── auth.spec.ts
    ├── auth-recovery.spec.ts
    ├── invitations.spec.ts
    ├── members.spec.ts
    ├── multi-tenancy.spec.ts
    ├── organization-archive.spec.ts
    └── sessions.spec.ts
```

O CI em `.github/workflows/ci.yml` sobe um PostgreSQL 18, aplica migrations,
roda unitários, integração, build e E2E com seed.
