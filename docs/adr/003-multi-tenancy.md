# ADR 003 — Multi-tenancy por organização

## Contexto

O produto atende várias empresas na mesma instância. O isolamento precisa ser
garantido tanto na aplicação quanto no banco.

## Decisão

Shared database, shared schema e `organizationId` em todas as entidades de
negócio. Relações entre entidades tenant-scoped usam chave estrangeira composta
(`[organizationId, id]`).

## Alternativas consideradas

- Schema por tenant.
- Database por tenant.
- Row-Level Security como única proteção.

## Consequências

- Operação e migrations simples.
- Toda query precisa filtrar pelo tenant; testes de acesso cruzado são
  obrigatórios.
- O `organizationId` do cliente nunca é usado como autorização.
- RLS pode ser adicionada como camada extra, sem substituir a autorização na
  aplicação.
