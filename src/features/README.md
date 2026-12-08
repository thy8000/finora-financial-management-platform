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

## Planejados

- `dashboard`: indicadores e relatórios.
- `transactions`: receitas, despesas, filtros e cancelamento.
- `accounts`: contas financeiras e saldos.
- `categories`: categorias personalizadas.
- `customers`: clientes e histórico.
- `invoices`: cobranças, itens e pagamentos.
- `reports`: relatórios e exportações.
- `subscriptions`: Stripe, planos e entitlements.
- `audit`: consulta e políticas de auditoria.

As pastas são criadas na medida em que cada fase é implementada, para não manter
abstrações vazias.
