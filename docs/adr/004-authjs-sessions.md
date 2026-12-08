# ADR 004 — Auth.js v5 com sessões JWT

## Contexto

O App Router exige uma integração de autenticação compatível com Server
Components, Server Actions e Route Handlers. O Auth.js v4 não é a linha adequada
para o App Router. O planejamento inicial previa **database sessions**, mas o
provider `Credentials` do Auth.js v5 grava a sessão como JWT internamente: o
branch de credenciais do `@auth/core` sempre chama `jwt.encode` e define o cookie
com o token, independentemente de `session.strategy`.

Com `database sessions`, esse valor não existiria na tabela `sessions`, e a
sessão não seria encontrada. Para manter database sessions com e-mail/senha,
seria necessário criar a sessão manualmente e definir o cookie interno do
Auth.js — acoplamento frágil à implementação da biblioteca.

## Decisão

Usar Auth.js v5 (beta fixada no lockfile) com:

- provider `Credentials` para e-mail/senha;
- Google opcional, habilitado apenas quando as credenciais existem;
- **sessão JWT** com validade de 7 dias;
- `tokenVersion` no `User`, incluído no token e conferido no callback `jwt`;
- `PrismaAdapter` para OAuth e criação de usuários;
- modelos `Account`, `Session` e `VerificationToken` mantidos no schema para
  compatibilidade com o adapter e evolução futura.

Quando a senha é redefinida, `tokenVersion` é incrementado. No próximo request,
o callback `jwt` detecta a divergência e retorna `null`, invalidando a sessão
antiga. Isso cobre “sair de todos os dispositivos” após troca de senha sem
implementar criptografia própria.

## Alternativas consideradas

- **Database sessions + login customizado:** criar a sessão e o cookie
  manualmente. Mais código sensível e dependente de detalhes internos do
  Auth.js.
- **Somente magic link/Google:** eliminaria senha, mas foge do escopo pedido.
- **Better Auth:** suporta e-mail/senha e database sessions nativamente, mas
  muda a stack definida no planejamento.

## Consequências

- O fluxo de credenciais é oficial e suportado pelo Auth.js.
- A revogação exige uma consulta ao banco no callback `jwt`; é um trade-off
  consciente em favor de segurança.
- Sessões JWT não são armazenadas na tabela `sessions`; a tabela permanece para
  compatibilidade e possível migração futura.
- Uma migração para database sessions exigirá repensar o login por credenciais.
- Rate limiting protege tentativas de login; mensagens não revelam se o e-mail
  existe.
