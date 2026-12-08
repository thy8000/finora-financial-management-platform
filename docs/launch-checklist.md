# Checklist de lançamento

## Código e qualidade

- [x] TypeScript strict sem erros.
- [x] ESLint e Prettier.
- [x] Build de produção.
- [x] 87 testes unitários.
- [x] 18 testes de integração.
- [x] 23 testes E2E.
- [x] CI no GitHub Actions.
- [x] Migrations versionadas.
- [x] Seed de demonstração fictício.

## Segurança

- [x] Sessão e autorização validadas no servidor.
- [x] Isolamento multi-tenant com testes de acesso cruzado.
- [x] FKs compostas em relações obrigatórias.
- [x] Senhas com bcrypt.
- [x] Tokens de verificação/reset/convite com hash e expiração.
- [x] Rate limiting em login/cadastro/recuperação/convites.
- [x] Webhooks Stripe com assinatura e idempotência.
- [x] Headers de segurança e CSP.
- [x] Logs estruturados com redação de campos sensíveis.
- [ ] Revisão externa de segurança (recomendada).
- [ ] Rate limiting distribuído com Redis/Upstash para múltiplas instâncias.

## Banco de dados

- [x] PostgreSQL configurado.
- [x] Migrations aplicáveis com `db:deploy`.
- [x] Índices iniciais.
- [x] Seed idempotente.
- [ ] Backup automático no provedor.
- [ ] Teste de restauração documentado executado.

## Stripe

- [ ] Produto e preço Pro criados no Stripe Test Mode.
- [ ] `STRIPE_SECRET_KEY` configurada.
- [ ] `STRIPE_PRICE_PRO_MONTHLY` configurado.
- [ ] Webhook `/api/webhooks/stripe` configurado.
- [ ] `STRIPE_WEBHOOK_SECRET` configurado.
- [ ] Upgrade Free → Pro testado com cartão de teste.
- [ ] Cancelamento no portal testado.
- [ ] Live Mode apenas quando houver cobrança real.

Ver [stripe-setup.md](stripe-setup.md).

## E-mail

- [ ] `RESEND_API_KEY` configurada.
- [ ] `EMAIL_FROM` com domínio verificado.
- [ ] Verificação de e-mail testada.
- [ ] Recuperação de senha testada.
- [ ] Convite de membro testado.

## Deploy e domínio

- [ ] Banco gerenciado criado.
- [ ] Variáveis de ambiente configuradas.
- [ ] `npm run db:deploy` executado.
- [ ] Deploy publicado.
- [ ] Domínio configurado.
- [ ] HTTPS ativo.
- [ ] `AUTH_URL` e `NEXT_PUBLIC_APP_URL` atualizados.
- [ ] `/api/health` responde `ok`.

## Observabilidade e operação

- [x] Logs estruturados.
- [x] Healthcheck.
- [x] Páginas de erro e loading.
- [ ] Monitoramento externo configurado.
- [ ] Alertas de erro 5xx.
- [ ] Backup agendado.
- [ ] Plano de rollback revisado.

## Portfólio

- [x] README completo.
- [x] Documentação de arquitetura, banco, segurança e testes.
- [x] ADRs.
- [x] Conta demo.
- [x] Screenshots.
- [ ] Vídeo ou GIF curto da demo.
- [ ] Descrição do projeto no GitHub.
- [ ] Link da demo no README.
