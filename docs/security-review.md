# Revisão de segurança

## Escopo

- Autenticação e sessão.
- Multi-tenancy e RBAC.
- Operações financeiras e cobranças.
- Webhooks e billing.
- Entrada de dados e uploads inexistentes.
- Headers, CSP, logs e dependências.

## Controles implementados

**Autenticação**

- bcrypt custo 12; limite de 72 bytes.
- Auth.js com JWT de 7 dias e `tokenVersion` para revogação.
- Tokens de verificação/reset/convite com hash SHA-256, expiração e uso único.
- Rate limiting em login, cadastro, recuperação, verificação e convites.
- Mensagens genéricas em login e recuperação.

**Autorização**

- Sessão, organização ativa, membership e permissão verificadas no servidor.
- `organizationId` do cliente nunca é prova de autorização.
- RBAC centralizado (`OWNER`, `ADMIN`, `MEMBER`).
- Testes de cookie manipulado, arquivamento e acesso cruzado.

**Dados**

- FKs compostas para conta, cliente e cobrança.
- `Decimal(19,2)` para dinheiro.
- Checks financeiros no banco.
- Soft delete/arquivamento preservando histórico.
- Auditoria de operações críticas.

**Cobranças**

- Pagamento, transação, invoice e auditoria na mesma transação.
- `idempotencyKey` única por organização.
- `SELECT FOR UPDATE` + `SERIALIZABLE` contra overpayment concorrente.
- Cancelamento bloqueado após pagamento.

**Stripe**

- Assinatura do webhook com corpo bruto.
- `ProcessedWebhookEvent` idempotente.
- Plano liberado somente após evento verificado.
- Checkout/portal restritos ao proprietário.

**Cabeçalhos e logs**

- CSP, HSTS em HTTPS, `X-Frame-Options`, `nosniff`, Referrer Policy,
  Permissions Policy, COOP/CORP.
- Logger JSON com redação de campos sensíveis.
- Healthcheck sem detalhes internos.

## Riscos conhecidos

| Risco                                     | Impacto     | Mitigação                                                                    |
| ----------------------------------------- | ----------- | ---------------------------------------------------------------------------- |
| `effect@3.20.0` via Prisma CLI            | dev-only    | advisory de ReDoS no parser; não afeta runtime. Reavaliar no Prisma 8.       |
| Auth.js v5 beta                           | médio       | versão fixada no lockfile; acompanhar changelog.                             |
| Rate limiting em memória                  | médio       | funciona em instância única; trocar por Redis em produção multi-instância.   |
| CSP usa `unsafe-inline` para scripts      | baixo/médio | exigido pelo bootstrap inline do Next; evoluir para nonce.                   |
| Stripe não testado com chaves reais no CI | médio       | fluxo de sync testado por integração; validar Test Mode antes do lançamento. |
| Sem monitoramento externo                 | médio       | configurar Sentry/alertas no deploy.                                         |
| Backups não automatizados no repositório  | médio       | configurar backup gerenciado e testar restauração.                           |

## Recomendações antes de produção

1. Configurar rate limiting distribuído.
2. Configurar Sentry ou equivalente + alertas 5xx.
3. Ativar backup automático e testar restauração.
4. Validar Stripe Test Mode ponta a ponta.
5. Avaliar CSP com nonce.
6. Rodar `npm audit` e revisar advisories.
7. Revisão externa de segurança, se possível.
