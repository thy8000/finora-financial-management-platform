# ADR 001 — Monolito modular

## Contexto

O Finora é um SaaS de portfólio com escopo amplo (autenticação, financeiro,
cobranças, relatórios e billing), mantido por uma pessoa. Microsserviços
adicionariam custo operacional sem benefício comprovado.

## Decisão

Adotar um monolito modular em um único projeto Next.js, com módulos internos por
domínio em `src/features` e camadas lógicas bem definidas.

## Alternativas consideradas

- Microsserviços desde o início.
- Monólito sem separação por domínio.
- Backend separado (NestJS) + frontend Next.js.

## Consequências

- Deploy único e simples.
- Regras de negócio testáveis fora da UI.
- Fronteiras internas precisam ser respeitadas por disciplina e revisão.
- Um módulo pode ser extraído no futuro se houver necessidade real.
