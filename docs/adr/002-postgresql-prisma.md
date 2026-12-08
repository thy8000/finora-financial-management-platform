# ADR 002 — PostgreSQL com Prisma 7

## Contexto

O domínio exige transações ACID, integridade referencial, tipos decimais e
consultas agregadas. O planejamento original previa Prisma; a versão 8 ainda está
em release candidate.

## Decisão

Usar PostgreSQL 18 com Prisma 7.10 e o driver adapter `@prisma/adapter-pg`, com o
generator `prisma-client` e output em `src/generated/prisma`.

## Alternativas consideradas

- Prisma 8 RC.
- Drizzle ORM.
- SQL puro com `pg`.

## Consequências

- Cliente gerado fora de `node_modules`, ignorado no Git e recriado por
  `prisma generate`.
- `prisma.config.ts` centraliza datasource e migrations.
- Node 24 é obrigatório (`>= 20.19`).
- O advisory do `effect` na CLI é aceito e documentado até o Prisma 8 estável.
- O adapter usa o pool do driver `pg`; timeouts devem ser configurados quando
  necessário.
