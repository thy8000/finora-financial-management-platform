# Segurança

## Princípios

- Autenticação e autorização são sempre verificadas no servidor.
- Ocultar botões na UI não é autorização.
- Toda consulta tenant-scoped filtra pelo `organizationId` autorizado.
- O `organizationId` enviado pelo cliente não é prova de autorização.
- Segredos existem apenas em variáveis server-side.
- Operações financeiras e webhooks são idempotentes.

## Variáveis de ambiente

`src/config/env.ts` valida o ambiente com Zod no carregamento do servidor. O
módulo importa `server-only` e falha rápido se algo obrigatório estiver ausente
ou inválido.

Nunca colocar segredos em `NEXT_PUBLIC_*`. A única variável pública prevista é
`NEXT_PUBLIC_APP_URL` (e, na Fase 6, a publishable key do Stripe).

## Autenticação

- Auth.js v5 com Prisma Adapter e **sessões JWT** (ver ADR 004).
- Senhas com bcrypt custo 12 e limite de 72 bytes validado no schema.
- Tokens de verificação, reset e convite armazenados apenas como hash SHA-256,
  com expiração e uso único.
- Mensagens de login e recuperação não revelam se o e-mail existe.
- Rate limiting em login, cadastro, recuperação, verificação e convites.
- Cookies `HttpOnly`, `SameSite=Lax` e `Secure` em produção.
- Revogação de sessões antigas via `tokenVersion` após troca de senha.
- A página `/settings/security` permite encerrar todas as sessões, invalidando
  qualquer JWT emitido anteriormente.
- Google OAuth é opcional e só é habilitado quando as credenciais existem.

O rate limiting atual é em memória (`src/server/rate-limit.ts`), adequado para
desenvolvimento e instância única. Em produção com múltiplas instâncias, deve ser
substituído por Redis/Upstash.

## Organização ativa

A organização ativa fica em um cookie `HttpOnly` (`finora_org`). O servidor
sempre valida o cookie contra a tabela `memberships`; se o valor for inválido ou
ausente, usa a primeira organização do usuário. O cookie nunca é usado como
prova de autorização.

## Convites

- O convite é vinculado ao e-mail, à organização e a um papel.
- O token é armazenado como hash, expira em 7 dias e só pode ser aceito uma vez.
- O aceite exige que o usuário autenticado tenha o mesmo e-mail do convite.
- A criação e o aceite geram `AuditLog`.

## Auditoria

`AuditLog` registra criação/edição/arquivamento da organização, convites,
alteração de papéis, remoção de membros, transferência de propriedade, aceite de
convite e encerramento de sessões. O `metadata` não deve conter senhas, tokens
ou dados pessoais desnecessários. A tela `/settings/audit` exibe as últimas 100
ações para `OWNER` e `ADMIN`.

## Arquivamento de organização

- Apenas o `OWNER` pode arquivar.
- O nome da organização precisa ser digitado para confirmar.
- `archivedAt` preserva os dados financeiros e remove a organização das
  organizações ativas.
- A organização ativa e o onboarding ignoram organizações arquivadas.
- A ação é registrada em `AuditLog`.

## CPF/CNPJ

Documentos informados são validados por dígito verificador em
`src/lib/document.ts`. A validação é aplicada aos dados da organização e será
aplicada aos clientes na Fase 4. Números de teste/documentos fictícios são usados
no seed.

## RBAC

Papéis: `OWNER`, `ADMIN`, `MEMBER`.

Permissões explícitas, verificadas no servidor:

- `transactions:read`, `transactions:create`, `transactions:update`,
  `transactions:cancel`
- `accounts:manage`, `categories:manage`
- `customers:manage`
- `members:invite`, `members:manage`
- `billing:manage`

`MEMBER` pode ler e criar/editar transações, mas não cancelar. Apenas `OWNER` e
`ADMIN` gerenciam contas e categorias. Toda operação financeira grava
`AuditLog`.

## Cobranças e pagamentos

- Pagamentos exigem organização, cobrança e conta autorizadas no servidor.
- O valor não pode ultrapassar o saldo restante da cobrança.
- `idempotencyKey` única por organização impede pagamento/receita duplicados.
- A cobrança é bloqueada com `SELECT FOR UPDATE` e a transação usa isolamento
  `Serializable`, evitando overpayment concorrente.
- Pagamento, transação de receita, atualização da cobrança e auditoria são
  atômicos.
- Cobranças com pagamentos não podem ser canceladas.
- CPF/CNPJ de clientes é validado quando informado.

O serviço central de autorização valida também se o usuário pertence à
organização ativa.

## Isolamento multi-tenant

- Chaves estrangeiras compostas no banco.
- Filtro por `organizationId` em toda query de negócio.
- Testes explícitos de acesso cruzado entre organizações.
- RLS do PostgreSQL pode ser adicionada como defesa extra, sem substituir a
  autorização da aplicação.

## Webhooks

- Validar assinatura com o corpo bruto da requisição.
- Registrar `ProcessedWebhookEvent` com unicidade por provider + event id.
- Processar de forma idempotente, tolerando reentrega e eventos fora de ordem.
- Responder com status apropriado e não vazar erros internos.

## Relatórios e exportações

- A exportação CSV exige sessão e organização ativa; o tenant vem do servidor,
  nunca de um `organizationId` na query.
- O relatório imprimível também exige organização ativa.
- Dados financeiros não são cacheados de forma compartilhada.
- O PDF é produzido pelo navegador a partir de uma página autenticada.

## Assinaturas e Stripe

- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` e preço ficam apenas no servidor.
- Checkout e portal exigem `billing:manage` (proprietário).
- O upgrade não é liberado pelo redirecionamento de sucesso; só após webhook
  verificado.
- Webhook usa corpo bruto e `stripe.webhooks.constructEvent`.
- `ProcessedWebhookEvent` garante idempotência por `provider + eventId`.
- Status/plano são sincronizados com upsert; eventos desconhecidos são ignorados.
- Limites de plano são validados no servidor em cada operação.
- Relatórios avançados e PDF consultam o plano no servidor.

## Cabeçalhos HTTP

`next.config.ts` aplica:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` restritiva

CSP com nonce será avaliada na Fase 7, junto com logs e monitoramento.

## LGPD

- Coletar apenas dados necessários de clientes.
- Validar CPF/CNPJ quando informado.
- Não armazenar dados sensíveis em logs ou metadata de auditoria.
- Definir política de retenção, backup e exclusão antes do lançamento.

## Segredos no repositório

`.env` é ignorado. `.env.example` contém apenas valores fictícios. A senha do
banco de desenvolvimento em `scripts/setup-db.sql` é local e não deve ser
reutilizada em nenhum ambiente real.
