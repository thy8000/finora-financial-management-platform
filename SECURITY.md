# Security Policy

## Versões suportadas

O projeto está em desenvolvimento de portfólio. Apenas a branch `main` recebe
correções de segurança.

## Como reportar

Não abra uma issue pública para vulnerabilidades. Use o recurso **Report a
vulnerability** do GitHub (Security Advisories) neste repositório ou entre em
contato com o mantenedor pelo perfil do GitHub.

Inclua:

- descrição do problema;
- passos para reproduzir;
- impacto estimado;
- versão/commit afetado;
- sugestão de correção, se houver.

Não inclua dados reais de terceiros, credenciais ou tokens.

## Escopo

- Autenticação e sessão.
- Isolamento entre organizações.
- Autorização/RBAC.
- Operações financeiras e cobranças.
- Webhooks Stripe.
- Exposição de segredos.
- Headers e configuração de deploy.

## Fora de escopo

- Ataques de engenharia social.
- DoS volumétrico.
- Vulnerabilidades em dependências sem impacto demonstrável no runtime.
- Ambientes de demonstração com dados fictícios.

## Boas práticas

- Nunca commitar `.env` ou chaves.
- Usar Stripe Test Mode durante o desenvolvimento.
- Rodar `npm audit` antes do deploy.
- Manter Node, Next.js, Prisma e Auth.js atualizados.
