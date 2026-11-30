"use server";

import { AccountType, TransactionType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { signOut } from "@/auth";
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
});

export async function logout() {
  await signOut({ redirectTo: "/" });
}

export async function createAccount(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const parsed = accountSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    initialBalance: formData.get("initialBalance"),
  });
  if (!parsed.success) redirect("/dashboard?error=invalid-account");

  const initialCents = parseCents(parsed.data.initialBalance);
  if (initialCents === null) redirect("/dashboard?error=invalid-account");

  await prisma.account.create({
    data: {
      userId: session.user.id,
      name: parsed.data.name,
      type: parsed.data.type,
      initialCents,
    },
  });

  revalidatePath("/dashboard");
  redirect("/dashboard?created=account");
}

export async function createTransaction(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const parsed = transactionSchema.safeParse({
    description: formData.get("description"),
    amount: formData.get("amount"),
    type: formData.get("type"),
    accountId: formData.get("accountId"),
    date: formData.get("date"),
  });
  if (!parsed.success) redirect("/dashboard?error=invalid-transaction");

  const amountCents = parseCents(parsed.data.amount);
  const [year, month, day] = parsed.data.date.split("-").map(Number);
  const transactionDate = new Date(Date.UTC(year, month - 1, day, 12));
  if (
    amountCents === null ||
    amountCents <= BigInt(0) ||
    transactionDate.toISOString().slice(0, 10) !== parsed.data.date
  ) {
    redirect("/dashboard?error=invalid-transaction");
  }

  const account = await prisma.account.findFirst({
    where: {
      id: parsed.data.accountId,
      userId: session.user.id,
      isArchived: false,
    },
    select: { id: true },
  });
  if (!account) redirect("/dashboard?error=invalid-account");

  await prisma.transaction.create({
    data: {
      userId: session.user.id,
      accountId: account.id,
      description: parsed.data.description,
      amountCents,
      type: parsed.data.type,
      status: "CONFIRMED",
      transactionDate,
      competenceDate: transactionDate,
    },
  });

  revalidatePath("/dashboard");
  redirect("/dashboard?created=transaction");
}
