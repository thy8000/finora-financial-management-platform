# Features

Cada subpasta representa um módulo de domínio. A estrutura interna recomendada é:

```text
features/<dominio>/
├── components/   # componentes específicos do domínio
├── actions/      # Server Actions (entrada + validação)
├── services/     # regras de negócio e casos de uso
├── schemas/      # schemas Zod
└── types/        # tipos do domínio
```

## Implementados

- `auth`: schemas, Server Actions, formulários de login/cadastro/recuperação e
  banner de verificação.
- `organizations`: criação/edição, convites, aceite, papéis e categorias padrão.
- `accounts`: contas financeiras, saldo conciliável e arquivamento.
- `categories`: categorias de receita/despesa, cor e arquivamento.
- `transactions`: receitas, despesas, status, pagamento, cancelamento, filtros,
  paginação e resumo.
- `customers`: cadastro, totais, histórico e arquivamento.
- `invoices`: cobranças, itens, pagamentos parciais/totais e idempotência.
- `dashboard`: cards, gráficos, períodos e indicadores realizados/previstos.
- `reports`: fluxo mensal, tabelas, CSV e versão para impressão/PDF.
- `subscriptions`: planos, entitlements, Checkout, portal, webhook e sincronização
  Stripe.

## Planejados

- `audit`: políticas e consultas adicionais de auditoria.

As pastas são criadas na medida em que cada fase é implementada, para não manter
abstrações vazias.
