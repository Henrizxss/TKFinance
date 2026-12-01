"use server";

import { AccountType, TransactionType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth, signOut } from "@/auth";
import { parseCents } from "@/lib/finance/money";
import { prisma } from "@/lib/prisma";

const accountSchema = z.object({
  name: z.string().trim().min(2).max(60),
  type: z.nativeEnum(AccountType),
  initialBalance: z.string(),
});

const transactionSchema = z.object({
  description: z.string().trim().min(2).max(120),
  amount: z.string(),
  type: z.nativeEnum(TransactionType).refine((type) => type !== TransactionType.TRANSFER),
  accountId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  categoryId: z.string().optional(),
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(50),
  type: z.enum(["INCOME", "EXPENSE"]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

const cardSchema = z.object({
  name: z.string().trim().min(2).max(60),
  issuer: z.string().trim().min(2).max(60),
  brand: z.string().trim().min(2).max(30),
  limit: z.string(),
  closingDay: z.coerce.number().int().min(1).max(28),
  dueDay: z.coerce.number().int().min(1).max(31),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

const budgetSchema = z.object({
  name: z.string().trim().min(2).max(60),
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
});

const goalSchema = z.object({
  name: z.string().trim().min(2).max(60),
  target: z.string(),
  targetDate: z.string(),
  description: z.string().trim().max(250),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

type BudgetCategoryEntry = { categoryId: string; plannedCents: bigint };

export async function logout() {
  await signOut({ redirectTo: "/" });
}

export async function createAccount(formData: FormData) {
  const userId = await requireUserId();
  const parsed = accountSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    initialBalance: formData.get("initialBalance"),
  });
  const returnTo = formData.get("returnTo") === "/accounts" ? "/accounts" : "/dashboard";
  if (!parsed.success) redirect(`${returnTo}?error=invalid-account`);

  const initialCents = parseCents(parsed.data.initialBalance);
  if (initialCents === null) redirect(`${returnTo}?error=invalid-account`);

  await prisma.account.create({
    data: {
      userId,
      name: parsed.data.name,
      type: parsed.data.type,
      initialCents,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/accounts");
  redirect(`${returnTo}?created=account`);
}

export async function updateAccount(formData: FormData) {
  const userId = await requireUserId();
  const accountId = readId(formData, "accountId");
  const parsed = accountSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    initialBalance: formData.get("initialBalance"),
  });
  if (!accountId || !parsed.success) redirect("/accounts?error=invalid-account");

  const initialCents = parseCents(parsed.data.initialBalance);
  if (initialCents === null) redirect("/accounts?error=invalid-account");

  const result = await prisma.account.updateMany({
    where: { id: accountId, userId },
    data: {
      name: parsed.data.name,
      type: parsed.data.type,
      initialCents,
    },
  });
  if (result.count === 0) redirect("/accounts?error=missing-account");

  revalidateFinancialPages();
  redirect("/accounts?updated=account");
}

export async function deleteAccount(formData: FormData) {
  const userId = await requireUserId();
  const accountId = readId(formData, "accountId");
  if (!accountId) redirect("/accounts?error=invalid-account");

  const account = await prisma.account.findFirst({
    where: { id: accountId, userId },
    select: { id: true },
  });
  if (!account) redirect("/accounts?error=missing-account");

  const transactionCount = await prisma.transaction.count({
    where: { userId, OR: [{ accountId }, { destinationId: accountId }] },
  });
  if (transactionCount > 0) redirect("/accounts?error=account-in-use");

  await prisma.account.deleteMany({ where: { id: accountId, userId } });
  revalidateFinancialPages();
  redirect("/accounts?deleted=account");
}

export async function toggleAccountArchive(formData: FormData) {
  const userId = await requireUserId();
  const accountId = readId(formData, "accountId");
  if (!accountId) redirect("/accounts?error=missing-account");

  const account = await prisma.account.findFirst({
    where: { id: accountId, userId },
    select: { isArchived: true },
  });
  if (!account) redirect("/accounts?error=missing-account");

  await prisma.account.updateMany({
    where: { id: accountId, userId },
    data: { isArchived: !account.isArchived },
  });
  revalidateFinancialPages();
  redirect(`/accounts?updated=${account.isArchived ? "account-restored" : "account-archived"}`);
}

export async function createTransaction(formData: FormData) {
  const userId = await requireUserId();
  const parsed = transactionSchema.safeParse(readTransactionForm(formData));
  if (!parsed.success) redirect("/transactions?error=invalid-transaction");

  const amountCents = parseCents(parsed.data.amount);
  const transactionDate = parseDate(parsed.data.date);
  if (amountCents === null || amountCents <= BigInt(0) || !transactionDate) {
    redirect("/transactions?error=invalid-transaction");
  }

  const account = await prisma.account.findFirst({
    where: { id: parsed.data.accountId, userId, isArchived: false },
    select: { id: true },
  });
  if (!account) redirect("/transactions?error=invalid-account");

  const categoryId = await validateTransactionCategory(
    parsed.data.categoryId,
    parsed.data.type,
    userId,
  );
  if (parsed.data.categoryId && !categoryId) redirect("/transactions?error=invalid-category");

  await prisma.transaction.create({
    data: {
      userId,
      accountId: account.id,
      categoryId,
      description: parsed.data.description,
      amountCents,
      type: parsed.data.type,
      status: "CONFIRMED",
      transactionDate,
      competenceDate: transactionDate,
    },
  });

  revalidateFinancialPages();
  redirect("/transactions?created=transaction");
}

export async function updateTransaction(formData: FormData) {
  const userId = await requireUserId();
  const transactionId = readId(formData, "transactionId");
  const parsed = transactionSchema.safeParse(readTransactionForm(formData));
  if (!transactionId || !parsed.success) redirect("/transactions?error=invalid-transaction");

  const amountCents = parseCents(parsed.data.amount);
  const transactionDate = parseDate(parsed.data.date);
  if (amountCents === null || amountCents <= BigInt(0) || !transactionDate) {
    redirect("/transactions?error=invalid-transaction");
  }

  const account = await prisma.account.findFirst({
    where: { id: parsed.data.accountId, userId, isArchived: false },
    select: { id: true },
  });
  if (!account) {
    const existingAccount = await prisma.transaction.findFirst({
      where: { id: transactionId, userId, accountId: parsed.data.accountId },
      select: { accountId: true },
    });
    if (!existingAccount) redirect("/transactions?error=invalid-account");
  }

  const categoryId = await validateTransactionCategory(
    parsed.data.categoryId,
    parsed.data.type,
    userId,
  );
  if (parsed.data.categoryId && !categoryId) redirect("/transactions?error=invalid-category");

  const result = await prisma.transaction.updateMany({
    where: { id: transactionId, userId, status: { not: "CANCELLED" } },
    data: {
      accountId: account?.id ?? parsed.data.accountId,
      categoryId: categoryId ?? null,
      description: parsed.data.description,
      amountCents,
      type: parsed.data.type,
      transactionDate,
      competenceDate: transactionDate,
    },
  });
  if (result.count === 0) redirect("/transactions?error=missing-transaction");

  revalidateFinancialPages();
  redirect("/transactions?updated=transaction");
}

export async function deleteTransaction(formData: FormData) {
  const userId = await requireUserId();
  const transactionId = readId(formData, "transactionId");
  if (!transactionId) redirect("/transactions?error=invalid-transaction");

  const result = await prisma.transaction.deleteMany({
    where: { id: transactionId, userId, status: { not: "CANCELLED" } },
  });
  if (result.count === 0) redirect("/transactions?error=missing-transaction");

  revalidateFinancialPages();
  redirect("/transactions?deleted=transaction");
}

export async function createCategory(formData: FormData) {
  const userId = await requireUserId();
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    color: formData.get("color"),
  });
  if (!parsed.success) redirect("/categories?error=invalid");

  let duplicate = false;
  try {
    await prisma.category.create({ data: { userId, ...parsed.data } });
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    duplicate = true;
  }
  if (duplicate) redirect("/categories?error=duplicate");

  revalidateFinancialPages();
  redirect("/categories?created=category");
}

export async function updateCategory(formData: FormData) {
  const userId = await requireUserId();
  const categoryId = readId(formData, "categoryId");
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    color: formData.get("color"),
  });
  if (!categoryId || !parsed.success) redirect("/categories?error=invalid");

  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
    select: {
      type: true,
      _count: { select: { transactions: true, budgetCategories: true } },
    },
  });
  if (!category) redirect("/categories?error=missing-category");
  if (
    category.type !== parsed.data.type &&
    (category._count.transactions > 0 || category._count.budgetCategories > 0)
  ) {
    redirect("/categories?error=category-in-use");
  }

  let duplicate = false;
  let missing = false;
  try {
    const result = await prisma.category.updateMany({
      where: { id: categoryId, userId },
      data: parsed.data,
    });
    missing = result.count === 0;
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    duplicate = true;
  }
  if (duplicate) redirect("/categories?error=duplicate");
  if (missing) redirect("/categories?error=missing-category");

  revalidateFinancialPages();
  redirect("/categories?updated=category");
}

export async function deleteCategory(formData: FormData) {
  const userId = await requireUserId();
  const categoryId = readId(formData, "categoryId");
  if (!categoryId) redirect("/categories?error=invalid");

  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
    select: { id: true },
  });
  if (!category) redirect("/categories?error=missing-category");

  const [transactions, budgetCategories] = await Promise.all([
    prisma.transaction.count({ where: { userId, categoryId } }),
    prisma.budgetCategory.count({ where: { categoryId, budget: { userId } } }),
  ]);
  if (transactions > 0 || budgetCategories > 0) redirect("/categories?error=category-in-use");

  await prisma.category.deleteMany({ where: { id: categoryId, userId } });
  revalidateFinancialPages();
  redirect("/categories?deleted=category");
}

export async function createCreditCard(formData: FormData) {
  const userId = await requireUserId();
  const parsed = cardSchema.safeParse(readCardForm(formData));
  if (!parsed.success) redirect("/accounts?error=invalid-card");

  const limitCents = parseCents(parsed.data.limit);
  if (limitCents === null || limitCents <= BigInt(0)) redirect("/accounts?error=invalid-card");

  await prisma.creditCard.create({
    data: {
      userId,
      name: parsed.data.name,
      issuer: parsed.data.issuer,
      brand: parsed.data.brand,
      limitCents,
      closingDay: parsed.data.closingDay,
      dueDay: parsed.data.dueDay,
      color: parsed.data.color,
    },
  });

  revalidatePath("/accounts");
  redirect("/accounts?created=card");
}

export async function updateCreditCard(formData: FormData) {
  const userId = await requireUserId();
  const cardId = readId(formData, "cardId");
  const parsed = cardSchema.safeParse(readCardForm(formData));
  if (!cardId || !parsed.success) redirect("/accounts?error=invalid-card");

  const limitCents = parseCents(parsed.data.limit);
  if (limitCents === null || limitCents <= BigInt(0)) redirect("/accounts?error=invalid-card");

  const result = await prisma.creditCard.updateMany({
    where: { id: cardId, userId },
    data: {
      name: parsed.data.name,
      issuer: parsed.data.issuer,
      brand: parsed.data.brand,
      limitCents,
      closingDay: parsed.data.closingDay,
      dueDay: parsed.data.dueDay,
      color: parsed.data.color,
    },
  });
  if (result.count === 0) redirect("/accounts?error=missing-card");

  revalidatePath("/accounts");
  redirect("/accounts?updated=card");
}

export async function deleteCreditCard(formData: FormData) {
  const userId = await requireUserId();
  const cardId = readId(formData, "cardId");
  if (!cardId) redirect("/accounts?error=invalid-card");

  const card = await prisma.creditCard.findFirst({
    where: { id: cardId, userId },
    select: { id: true },
  });
  if (!card) redirect("/accounts?error=missing-card");

  const [purchases, invoices] = await Promise.all([
    prisma.creditCardPurchase.count({ where: { cardId, userId } }),
    prisma.invoice.count({ where: { cardId, userId } }),
  ]);
  if (purchases > 0 || invoices > 0) redirect("/accounts?error=card-in-use");

  await prisma.creditCard.deleteMany({ where: { id: cardId, userId } });
  revalidatePath("/accounts");
  redirect("/accounts?deleted=card");
}

export async function createBudget(formData: FormData) {
  const userId = await requireUserId();
  const parsed = budgetSchema.safeParse({
    name: formData.get("name"),
    year: formData.get("year"),
    month: formData.get("month"),
  });
  const entries = readBudgetCategories(formData);
  if (!parsed.success || !entries) redirect("/budgets?error=invalid-budget");
  if (!(await budgetCategoriesBelongToUser(entries, userId))) redirect("/budgets?error=invalid-budget");

  let duplicate = false;
  try {
    await prisma.budget.create({
      data: {
        userId,
        ...parsed.data,
        categories: { create: entries },
      },
    });
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    duplicate = true;
  }
  if (duplicate) redirect("/budgets?error=duplicate-budget");

  revalidateFinancialPages();
  redirect("/budgets?created=budget");
}

export async function updateBudget(formData: FormData) {
  const userId = await requireUserId();
  const budgetId = readId(formData, "budgetId");
  const parsed = budgetSchema.safeParse({
    name: formData.get("name"),
    year: formData.get("year"),
    month: formData.get("month"),
  });
  const entries = readBudgetCategories(formData);
  if (!budgetId || !parsed.success || !entries) redirect("/budgets?error=invalid-budget");
  if (!(await budgetCategoriesBelongToUser(entries, userId))) redirect("/budgets?error=invalid-budget");

  const budget = await prisma.budget.findFirst({
    where: { id: budgetId, userId },
    select: { id: true },
  });
  if (!budget) redirect("/budgets?error=missing-budget");

  let duplicate = false;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.budget.updateMany({
        where: { id: budgetId, userId },
        data: parsed.data,
      });
      await tx.budgetCategory.deleteMany({ where: { budgetId } });
      await tx.budgetCategory.createMany({
        data: entries.map((entry) => ({ budgetId, ...entry })),
      });
    });
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    duplicate = true;
  }
  if (duplicate) redirect("/budgets?error=duplicate-budget");

  revalidateFinancialPages();
  redirect("/budgets?updated=budget");
}

export async function deleteBudget(formData: FormData) {
  const userId = await requireUserId();
  const budgetId = readId(formData, "budgetId");
  if (!budgetId) redirect("/budgets?error=missing-budget");

  const result = await prisma.budget.deleteMany({ where: { id: budgetId, userId } });
  if (result.count === 0) redirect("/budgets?error=missing-budget");

  revalidateFinancialPages();
  redirect("/budgets?deleted=budget");
}

export async function createGoal(formData: FormData) {
  const userId = await requireUserId();
  const parsed = goalSchema.safeParse({
    name: formData.get("name"),
    target: formData.get("target"),
    targetDate: formData.get("targetDate") ?? "",
    description: formData.get("description") ?? "",
    color: formData.get("color"),
  });
  if (!parsed.success) redirect("/budgets?error=invalid-goal");

  const targetCents = parseCents(parsed.data.target);
  const targetDate = parsed.data.targetDate ? parseDate(parsed.data.targetDate) : null;
  if (targetCents === null || targetCents <= BigInt(0) || (parsed.data.targetDate && !targetDate)) {
    redirect("/budgets?error=invalid-goal");
  }

  await prisma.financialGoal.create({
    data: {
      userId,
      name: parsed.data.name,
      targetCents,
      targetDate,
      description: parsed.data.description || null,
      color: parsed.data.color,
    },
  });

  revalidatePath("/budgets");
  redirect("/budgets?created=goal");
}

export async function updateGoal(formData: FormData) {
  const userId = await requireUserId();
  const goalId = readId(formData, "goalId");
  const parsed = goalSchema.safeParse({
    name: formData.get("name"),
    target: formData.get("target"),
    targetDate: formData.get("targetDate") ?? "",
    description: formData.get("description") ?? "",
    color: formData.get("color"),
  });
  if (!goalId || !parsed.success) redirect("/budgets?error=invalid-goal");

  const targetCents = parseCents(parsed.data.target);
  const targetDate = parsed.data.targetDate ? parseDate(parsed.data.targetDate) : null;
  if (targetCents === null || targetCents <= BigInt(0) || (parsed.data.targetDate && !targetDate)) {
    redirect("/budgets?error=invalid-goal");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.financialGoal.updateMany({
      where: { id: goalId, userId },
      data: {
        name: parsed.data.name,
        targetCents,
        targetDate,
        description: parsed.data.description || null,
        color: parsed.data.color,
      },
    });
    if (result.count === 0) return false;

    const goal = await tx.financialGoal.findFirst({
      where: { id: goalId, userId },
      select: { currentCents: true },
    });
    if (!goal) throw new Error("Financial goal disappeared during update.");

    await tx.financialGoal.updateMany({
      where: { id: goalId, userId },
      data: { status: goal.currentCents >= targetCents ? "COMPLETED" : "ACTIVE" },
    });
    return true;
  });
  if (!updated) redirect("/budgets?error=missing-goal");

  revalidatePath("/budgets");
  redirect("/budgets?updated=goal");
}

export async function deleteGoal(formData: FormData) {
  const userId = await requireUserId();
  const goalId = readId(formData, "goalId");
  if (!goalId) redirect("/budgets?error=missing-goal");

  const result = await prisma.financialGoal.deleteMany({ where: { id: goalId, userId } });
  if (result.count === 0) redirect("/budgets?error=missing-goal");

  revalidatePath("/budgets");
  redirect("/budgets?deleted=goal");
}

export async function addGoalContribution(formData: FormData) {
  const userId = await requireUserId();
  const goalId = readId(formData, "goalId");
  const amount = formData.get("amount");
  const note = z.string().trim().max(100).safeParse(formData.get("note") ?? "");
  const amountCents = typeof amount === "string" ? parseCents(amount) : null;
  if (!goalId || !note.success || amountCents === null || amountCents <= BigInt(0)) {
    redirect("/budgets?error=invalid-contribution");
  }

  const contributed = await prisma.$transaction(async (tx) => {
    const updated = await tx.financialGoal.updateMany({
      where: { id: goalId, userId, status: "ACTIVE" },
      data: { currentCents: { increment: amountCents } },
    });
    if (updated.count === 0) return false;

    const goal = await tx.financialGoal.findFirst({
      where: { id: goalId, userId },
      select: { targetCents: true, currentCents: true },
    });
    if (!goal) throw new Error("Financial goal disappeared during contribution.");
    if (goal.currentCents >= goal.targetCents) {
      await tx.financialGoal.updateMany({
        where: { id: goalId, userId, status: "ACTIVE" },
        data: { status: "COMPLETED" },
      });
    }

    await tx.goalContribution.create({
      data: {
        goalId,
        amountCents,
        type: "CONTRIBUTION",
        note: note.data || null,
      },
    });
    return true;
  });
  if (!contributed) redirect("/budgets?error=missing-goal");

  revalidatePath("/budgets");
  redirect("/budgets?created=contribution");
}

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

function readTransactionForm(formData: FormData) {
  return {
    description: formData.get("description"),
    amount: formData.get("amount"),
    type: formData.get("type"),
    accountId: formData.get("accountId"),
    date: formData.get("date"),
    categoryId: formData.get("categoryId") ? String(formData.get("categoryId")) : undefined,
  };
}

function readCardForm(formData: FormData) {
  return {
    name: formData.get("name"),
    issuer: formData.get("issuer"),
    brand: formData.get("brand"),
    limit: formData.get("limit"),
    closingDay: formData.get("closingDay"),
    dueDay: formData.get("dueDay"),
    color: formData.get("color"),
  };
}

function readId(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.length > 0 ? value : null;
}

function parseDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return date.toISOString().slice(0, 10) === value ? date : null;
}

async function validateTransactionCategory(
  categoryId: string | undefined,
  type: "INCOME" | "EXPENSE",
  userId: string,
) {
  if (!categoryId) return undefined;
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId, type },
    select: { id: true },
  });
  return category?.id;
}

function readBudgetCategories(formData: FormData): BudgetCategoryEntry[] | null {
  const entries: BudgetCategoryEntry[] = [];
  const seen = new Set<string>();

  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("limit_")) continue;
    if (typeof value !== "string") return null;
    const amount = value.trim();
    if (!amount) continue;

    const categoryId = key.slice("limit_".length);
    const plannedCents = parseCents(amount);
    if (!categoryId || seen.has(categoryId) || plannedCents === null || plannedCents <= BigInt(0)) {
      return null;
    }
    seen.add(categoryId);
    entries.push({ categoryId, plannedCents });
  }

  return entries.length > 0 ? entries : null;
}

async function budgetCategoriesBelongToUser(
  entries: BudgetCategoryEntry[],
  userId: string,
) {
  const categories = await prisma.category.findMany({
    where: {
      userId,
      type: "EXPENSE",
      id: { in: entries.map((entry) => entry.categoryId) },
    },
    select: { id: true },
  });
  return categories.length === entries.length;
}

function isUniqueConstraintError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

function revalidateFinancialPages() {
  for (const path of ["/dashboard", "/transactions", "/categories", "/accounts", "/reports", "/budgets"]) {
    revalidatePath(path);
  }
}
