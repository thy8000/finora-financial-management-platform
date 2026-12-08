import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { addDays, startOfDay, subDays } from "date-fns";

import { PrismaClient } from "../src/generated/prisma/client";
import { DEFAULT_CATEGORIES } from "../src/features/organizations/default-categories";
import { hashPassword } from "../src/lib/password";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL não definida.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const DEMO_EMAIL = "demo@finora.app";
const DEMO_PASSWORD = "Finora123!";
const ORGANIZATION_SLUG = "finora-demo";

function daysAgo(days: number) {
  return startOfDay(subDays(new Date(), days));
}

function daysFromNow(days: number) {
  return startOfDay(addDays(new Date(), days));
}

async function main() {
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {
      name: "Usuário Demo",
      passwordHash,
      emailVerified: new Date(),
    },
    create: {
      name: "Usuário Demo",
      email: DEMO_EMAIL,
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const organization = await prisma.organization.upsert({
    where: { slug: ORGANIZATION_SLUG },
    update: { name: "Finora Demo", invoiceSequence: 1 },
    create: {
      name: "Finora Demo",
      slug: ORGANIZATION_SLUG,
      document: "11.222.333/0001-81",
      email: "contato@finora.demo",
      phone: "(11) 99999-0000",
      timezone: "America/Sao_Paulo",
      currency: "BRL",
      invoiceSequence: 1,
    },
  });

  await prisma.membership.upsert({
    where: {
      userId_organizationId: {
        userId: user.id,
        organizationId: organization.id,
      },
    },
    update: { role: "OWNER" },
    create: {
      userId: user.id,
      organizationId: organization.id,
      role: "OWNER",
    },
  });

  // A organização de demonstração usa o plano Pro para exibir todos os recursos.
  await prisma.subscription.upsert({
    where: { organizationId: organization.id },
    update: {
      plan: "PRO",
      status: "ACTIVE",
      cancelAtPeriodEnd: false,
      currentPeriodStart: new Date(),
      currentPeriodEnd: addDays(new Date(), 365),
    },
    create: {
      organizationId: organization.id,
      plan: "PRO",
      status: "ACTIVE",
      currentPeriodStart: new Date(),
      currentPeriodEnd: addDays(new Date(), 365),
    },
  });

  for (const category of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: {
        organizationId_name_type: {
          organizationId: organization.id,
          name: category.name,
          type: category.type,
        },
      },
      update: { color: category.color, isDefault: true, isActive: true },
      create: {
        organizationId: organization.id,
        name: category.name,
        type: category.type,
        color: category.color,
        isDefault: true,
      },
    });
  }

  const categories = await prisma.category.findMany({
    where: { organizationId: organization.id },
    select: { id: true, name: true, type: true },
  });

  const categoryByName = new Map(
    categories.map((category) => [category.name, category]),
  );

  let checkingAccount = await prisma.financialAccount.findFirst({
    where: { organizationId: organization.id, name: "Conta principal" },
    select: { id: true },
  });

  checkingAccount ??= await prisma.financialAccount.create({
    data: {
      organizationId: organization.id,
      name: "Conta principal",
      type: "CHECKING",
      initialBalance: "5000.00",
      currency: "BRL",
    },
    select: { id: true },
  });

  let cashAccount = await prisma.financialAccount.findFirst({
    where: { organizationId: organization.id, name: "Caixa" },
    select: { id: true },
  });

  cashAccount ??= await prisma.financialAccount.create({
    data: {
      organizationId: organization.id,
      name: "Caixa",
      type: "CASH",
      initialBalance: "800.00",
      currency: "BRL",
    },
    select: { id: true },
  });

  let studioAurora = await prisma.customer.findFirst({
    where: { organizationId: organization.id, name: "Studio Aurora" },
    select: { id: true },
  });

  studioAurora ??= await prisma.customer.create({
    data: {
      organizationId: organization.id,
      name: "Studio Aurora",
      email: "contato@studioaurora.demo",
      phone: "(11) 98888-1111",
      document: "45.723.174/0001-10",
      city: "São Paulo",
      state: "SP",
      notes: "Cliente de exemplo criado pelo seed.",
    },
    select: { id: true },
  });

  let padaria = await prisma.customer.findFirst({
    where: { organizationId: organization.id, name: "Padaria Pão Dourado" },
    select: { id: true },
  });

  padaria ??= await prisma.customer.create({
    data: {
      organizationId: organization.id,
      name: "Padaria Pão Dourado",
      email: "contato@paodourado.demo",
      phone: "(11) 97777-2222",
      city: "São Paulo",
      state: "SP",
    },
    select: { id: true },
  });

  const transactionCount = await prisma.transaction.count({
    where: { organizationId: organization.id },
  });

  if (transactionCount === 0) {
    await prisma.transaction.createMany({
      data: [
        {
          organizationId: organization.id,
          financialAccountId: checkingAccount.id,
          categoryId: categoryByName.get("Serviços")?.id,
          customerId: studioAurora.id,
          description: "Projeto site institucional",
          amount: "4800.00",
          type: "INCOME",
          status: "PAID",
          transactionDate: daysAgo(12),
          dueDate: daysAgo(12),
          paidAt: daysAgo(11),
          createdById: user.id,
        },
        {
          organizationId: organization.id,
          financialAccountId: checkingAccount.id,
          categoryId: categoryByName.get("Serviços")?.id,
          customerId: padaria.id,
          description: "Consultoria mensal",
          amount: "2200.00",
          type: "INCOME",
          status: "PAID",
          transactionDate: daysAgo(5),
          dueDate: daysAgo(5),
          paidAt: daysAgo(5),
          createdById: user.id,
        },
        {
          organizationId: organization.id,
          financialAccountId: checkingAccount.id,
          categoryId: categoryByName.get("Vendas")?.id,
          customerId: studioAurora.id,
          description: "Proposta landing page",
          amount: "3500.00",
          type: "INCOME",
          status: "PENDING",
          transactionDate: daysAgo(1),
          dueDate: daysFromNow(7),
          createdById: user.id,
        },
        {
          organizationId: organization.id,
          financialAccountId: checkingAccount.id,
          categoryId: categoryByName.get("Aluguel")?.id,
          description: "Aluguel do escritório",
          amount: "1800.00",
          type: "EXPENSE",
          status: "PAID",
          transactionDate: daysAgo(15),
          dueDate: daysAgo(15),
          paidAt: daysAgo(14),
          createdById: user.id,
        },
        {
          organizationId: organization.id,
          financialAccountId: checkingAccount.id,
          categoryId: categoryByName.get("Software")?.id,
          description: "Assinatura de ferramentas",
          amount: "289.90",
          type: "EXPENSE",
          status: "PAID",
          transactionDate: daysAgo(3),
          dueDate: daysAgo(3),
          paidAt: daysAgo(3),
          createdById: user.id,
        },
        {
          organizationId: organization.id,
          financialAccountId: cashAccount.id,
          categoryId: categoryByName.get("Outras despesas")?.id,
          description: "Conta de energia",
          amount: "240.00",
          type: "EXPENSE",
          status: "PENDING",
          transactionDate: daysAgo(2),
          dueDate: daysFromNow(5),
          createdById: user.id,
        },
        {
          organizationId: organization.id,
          financialAccountId: checkingAccount.id,
          categoryId: categoryByName.get("Outras despesas")?.id,
          description: "Internet do escritório",
          amount: "199.90",
          type: "EXPENSE",
          status: "PENDING",
          transactionDate: daysAgo(20),
          dueDate: daysAgo(10),
          createdById: user.id,
        },
      ],
    });
  }

  const invoice = await prisma.invoice.upsert({
    where: {
      organizationId_number: {
        organizationId: organization.id,
        number: "2026-0001",
      },
    },
    update: {},
    create: {
      organizationId: organization.id,
      customerId: studioAurora.id,
      number: "2026-0001",
      description: "Landing page e manutenção mensal",
      subtotal: "4500.00",
      discount: "200.00",
      total: "4300.00",
      status: "PENDING",
      issueDate: daysAgo(2),
      dueDate: daysFromNow(10),
      items: {
        create: [
          {
            description: "Landing page",
            quantity: "1.000",
            unitPrice: "3500.00",
            total: "3500.00",
            sortOrder: 0,
          },
          {
            description: "Manutenção mensal",
            quantity: "1.000",
            unitPrice: "1000.00",
            total: "1000.00",
            sortOrder: 1,
          },
        ],
      },
    },
  });

  const invoiceItemCount = await prisma.invoiceItem.count({
    where: { invoiceId: invoice.id },
  });

  if (invoiceItemCount === 0) {
    await prisma.invoiceItem.createMany({
      data: [
        {
          invoiceId: invoice.id,
          description: "Landing page",
          quantity: "1.000",
          unitPrice: "3500.00",
          total: "3500.00",
          sortOrder: 0,
        },
        {
          invoiceId: invoice.id,
          description: "Manutenção mensal",
          quantity: "1.000",
          unitPrice: "1000.00",
          total: "1000.00",
          sortOrder: 1,
        },
      ],
    });
  }

  console.info("Seed concluído.");
  console.info(`Organização: ${organization.name} (${organization.slug})`);
  console.info(`Login: ${DEMO_EMAIL}`);
  console.info(`Senha: ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
