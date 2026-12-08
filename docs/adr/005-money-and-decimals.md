# ADR 005 — Dinheiro e decimais

## Contexto

Cálculos financeiros com `number` introduzem erro de ponto flutuante e podem
gerar divergências de centavos.

## Decisão

Persistir dinheiro como `Decimal(19,2)` no PostgreSQL. No servidor, usar
`Prisma.Decimal` (ou `decimal.js`) em todos os cálculos. Serializar para o
cliente como string.

## Alternativas consideradas

- `float`/`double precision`.
- Inteiros em centavos.
- `number` com arredondamento manual.

## Consequências

- Consistência em somas, rateios e pagamentos parciais.
- Necessidade de conversão explícita na borda (formulários e exibição).
- `Intl.NumberFormat` é usado apenas para apresentação, nunca para cálculo.
- Testes unitários cobrem arredondamento, saldo e pagamentos parciais.
