# Regras de negócio

## Valores monetários

- Persistir em `Decimal(19,2)`, nunca `float`.
- O valor de uma transação é sempre positivo; `type` define entrada ou saída.
- Cálculos no servidor usam `Prisma.Decimal` ou `decimal.js`.
- Valores serializados para o cliente são strings.
- Formatação para exibição fica centralizada em `src/lib/format.ts`.

## Datas e timezone

- Instantes são persistidos em UTC.
- A timezone de apresentação inicial é `America/Sao_Paulo`.
- Datas de vencimento são datas civis (`YYYY-MM-DD`), sem deslocamento de fuso.
- Limites de dia/mês e horário de verão devem ter testes.

## Implementação do núcleo financeiro

- Saldo da conta = saldo inicial + receitas `PAID` − despesas `PAID`.
- Transações `PENDING` e `CANCELLED` não entram no saldo realizado.
- O status `PAID` exige `paidAt`; o banco também valida isso por constraint.
- Cancelamento exige `cancelledAt`, preserva o histórico e pode registrar motivo.
- Conta com transações pendentes não pode ser arquivada.
- Categoria com transações não pode mudar de `INCOME` para `EXPENSE` ou
  vice-versa.
- Atraso é derivado de `PENDING` + `dueDate` anterior à data civil de São Paulo.
- Valores são parseados em centavos na borda e persistidos como `Decimal(19,2)`.

## Receitas, despesas e saldo

- Receita aumenta o saldo da conta quando efetivamente recebida.
- Despesa reduz o saldo quando efetivamente paga.
- Lançamentos `PENDING` não alteram o saldo realizado.
- `OVERDUE` é derivado (`PENDING` + vencimento no passado); não é persistido sem
  processo confiável de atualização.
- Cancelamentos preservam histórico. Transações pagas não são apagadas
  fisicamente.
- O dashboard distingue realizado de previsto.

## Cobranças e pagamentos

- Uma cobrança pode ter vários pagamentos.
- Pagamento parcial atualiza total pago e saldo restante.
- A cobrança vira `PAID` quando o total recebido alcança o total devido.
- Cada pagamento confirmado gera exatamente uma transação de receita
  correspondente.
- O total pago não ultrapassa o saldo devido, salvo regra explícita de
  crédito/adiantamento.
- Registrar pagamento, atualizar a cobrança e criar a transação ocorrem na mesma
  transação de banco.
- A operação possui chave de idempotência para impedir receita duplicada.

### Implementação de cobranças

- O número é sequencial por organização (`AAAA-0001`) e incrementado
  atomicamente na criação.
- `subtotal` é a soma de `quantidade × preço unitário`; `total = subtotal −
desconto`.
- Desconto não pode ultrapassar o subtotal; total deve ser maior que zero.
- Uma cobrança nova nasce como `PENDING`.
- Pagamento parcial muda para `PARTIALLY_PAID`; ao atingir o total, vira `PAID` e
  recebe `paidAt`.
- Pagamentos concorrentes são serializados com `SELECT FOR UPDATE` por cobrança e
  isolamento `Serializable`.
- `idempotencyKey` única por organização evita pagamento/receita duplicados.
- Cada pagamento cria uma `Transaction` `INCOME`/`PAID` vinculada ao cliente.
- Cobrança com qualquer pagamento não pode ser cancelada.

## Dashboard e relatórios

- Realizado considera somente transações `PAID`.
- Previsto considera transações `PENDING`.
- O período do dashboard filtra transações por `transactionDate`.
- “Contas a pagar” soma despesas pendentes da organização.
- “Contas a receber” soma receitas pendentes + saldo restante de cobranças
  abertas.
- Atraso de transação: `PENDING` + `dueDate` anterior a hoje.
- Atraso de cobrança: `PENDING`/`PARTIALLY_PAID` + `dueDate` anterior a hoje.
- Exportação CSV inclui transações não canceladas do período e não mistura
  tenants.
- O PDF é gerado pela impressão do relatório limpo no navegador.

## Transferências

- Transferência entre contas da mesma organização não é receita nem despesa
  consolidada.
- Deve gerar saída/entrada vinculadas ou um registro de transferência com
  consistência atômica.

## Categorias

- `INCOME` só pode ser usada em transação de receita.
- `EXPENSE` só pode ser usada em transação de despesa.
- Categorias podem ser arquivadas sem perder o histórico.

## Organizações e membros

- Um usuário pode pertencer a várias organizações com papéis diferentes.
- O papel é sempre resolvido na organização ativa, nunca globalmente.
- Membros não cancelam transações nem gerenciam assinatura.
- Apenas o `OWNER` altera papéis e exclui a organização.
- Um convite é vinculado ao e-mail, expira em 7 dias e só pode ser aceito uma
  vez.
- O aceite exige que o usuário autenticado tenha o mesmo e-mail do convite.
- O papel do `OWNER` não pode ser alterado; administradores só podem convidar
  membros, não outros administradores.
- O proprietário pode remover administradores e membros, mas não a si mesmo nem
  outro proprietário.
- A transferência de propriedade rebaixa o proprietário atual para `ADMIN` e
  promove o membro escolhido para `OWNER`.
- O arquivamento exige confirmação pelo nome da organização, preserva o
  histórico financeiro e remove a organização das organizações ativas.
- CPF/CNPJ, quando informado, precisa ser válido.

## Limites de plano

| Recurso        | Free    | Pro       |
| -------------- | ------- | --------- |
| Usuários       | 1       | 5         |
| Clientes       | 20      | Ilimitado |
| Transações     | 100/mês | Ilimitado |
| Relatórios     | Básicos | Avançados |
| Exportação PDF | Não     | Sim       |

Os limites ficam em uma camada central de entitlements e são validados no
servidor. Não espalhar números de plano pelo código.

- Membros: bloqueia convite/aceite acima do limite.
- Clientes: bloqueia criação acima do limite (clientes não arquivados).
- Transações: conta transações não canceladas do mês corrente, incluindo
  recebimentos de cobrança.
- Relatórios avançados e PDF consultam o plano no servidor.
- Demo usa Pro de demonstração, sem cobrança Stripe.

## Assinatura do SaaS

- A confirmação de plano vem de eventos Stripe verificados, não do
  redirecionamento de sucesso do Checkout.
- Eventos fora de ordem e reentregas são tratados de forma idempotente.
- O status interno é um enum próprio, mapeado explicitamente a partir do
  Stripe.
- `active` e `trialing` liberam Pro; os demais status voltam para Free.
- `ProcessedWebhookEvent` registra cada evento por provider + eventId.
- Checkout e portal exigem o papel de proprietário (`billing:manage`).
