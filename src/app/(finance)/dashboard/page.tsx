import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Plus,
  Wallet,
} from "lucide-react";
import { Suspense } from "react";
import { auth } from "@/auth";
import { CashflowChart, type CashflowPoint } from "@/components/finance/cashflow-chart";
import { ExpenseBreakdownChart, type CategorySlice } from "@/components/finance/expense-breakdown-chart";
import { NavigationSubmitButton, SubmitButton } from "@/components/finance/submit-button";
import { formatCents } from "@/lib/finance/money";
import { prisma } from "@/lib/prisma";
import { createAccount, logout } from "./actions";

type DashboardParams = Promise<{ period?: string; created?: string; error?: string }>;
type PeriodKey = "7d" | "30d" | "6m" | "1y";

const periodOptions: { key: PeriodKey; label: string; days: number }[] = [
  { key: "7d", label: "Últimos 7 dias", days: 7 },
  { key: "30d", label: "Últimos 30 dias", days: 30 },
  { key: "6m", label: "Últimos 6 meses", days: 183 },
  { key: "1y", label: "Último ano", days: 365 },
];

export default function DashboardPage({ searchParams }: { searchParams: DashboardParams }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1480px] px-4 py-8 sm:px-7 xl:px-10" aria-busy="true">
          <div className="surface-card h-40 animate-pulse" />
          <p role="status" className="sr-only">Carregando seu resumo financeiro...</p>
        </main>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DashboardContent({ searchParams }: { searchParams: DashboardParams }) {
  await connection();
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const params = await searchParams;
  const period = periodOptions.find((option) => option.key === params.period) ?? periodOptions[1];
  const userId = session.user.id;
  const periodEnd = new Date();
  const currentStart = new Date(periodEnd.getTime() - period.days * 24 * 60 * 60 * 1000);
  const previousStart = new Date(currentStart.getTime() - period.days * 24 * 60 * 60 * 1000);

  const [
    accounts,
    accountTotals,
    incomingTransfers,
    periodTransactions,
    recentTransactions,
    budgets,
    goals,
  ] = await Promise.all([
    prisma.account.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, initialCents: true, color: true, isArchived: true },
    }),
    prisma.transaction.groupBy({
      by: ["accountId", "type"],
      where: { userId, status: "CONFIRMED" },
      _sum: { amountCents: true },
    }),
    prisma.transaction.groupBy({
      by: ["destinationId"],
      where: { userId, status: "CONFIRMED", type: "TRANSFER", destinationId: { not: null } },
      _sum: { amountCents: true },
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        status: "CONFIRMED",
        transactionDate: { gte: previousStart, lt: periodEnd },
        type: { in: ["INCOME", "EXPENSE"] },
      },
      orderBy: { transactionDate: "asc" },
      select: {
        type: true,
        amountCents: true,
        transactionDate: true,
        category: { select: { name: true, color: true } },
      },
    }),
    prisma.transaction.findMany({
      where: { userId, status: { not: "CANCELLED" } },
      orderBy: { transactionDate: "desc" },
      take: 6,
      select: {
        id: true,
        description: true,
        amountCents: true,
        type: true,
        status: true,
        transactionDate: true,
        account: { select: { name: true } },
        category: { select: { name: true } },
      },
    }),
    prisma.budget.findMany({
      where: { userId, year: periodEnd.getFullYear(), month: periodEnd.getMonth() + 1 },
      include: { categories: { select: { plannedCents: true } } },
      take: 3,
    }),
    prisma.financialGoal.findMany({
      where: { userId, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { id: true, name: true, targetCents: true, currentCents: true },
    }),
  ]);

  const balances = new Map(accounts.map((account) => [account.id, account.initialCents]));
  for (const total of accountTotals) {
    const amount = total._sum.amountCents ?? BigInt(0);
    const balance = balances.get(total.accountId) ?? BigInt(0);
    balances.set(total.accountId, total.type === "INCOME" ? balance + amount : balance - amount);
  }
  for (const total of incomingTransfers) {
    if (!total.destinationId) continue;
    const balance = balances.get(total.destinationId) ?? BigInt(0);
    balances.set(total.destinationId, balance + (total._sum.amountCents ?? BigInt(0)));
  }
  const totalBalance = [...balances.values()].reduce((sum, value) => sum + value, BigInt(0));
  const income = periodTransactions
    .filter((transaction) => transaction.transactionDate >= currentStart && transaction.type === "INCOME")
    .reduce((sum, transaction) => sum + transaction.amountCents, BigInt(0));
  const expenses = periodTransactions
    .filter((transaction) => transaction.transactionDate >= currentStart && transaction.type === "EXPENSE")
    .reduce((sum, transaction) => sum + transaction.amountCents, BigInt(0));
  const previousIncome = periodTransactions
    .filter((transaction) => transaction.transactionDate < currentStart && transaction.type === "INCOME")
    .reduce((sum, transaction) => sum + transaction.amountCents, BigInt(0));
  const previousExpenses = periodTransactions
    .filter((transaction) => transaction.transactionDate < currentStart && transaction.type === "EXPENSE")
    .reduce((sum, transaction) => sum + transaction.amountCents, BigInt(0));
  const savings = income - expenses;
  const previousSavings = previousIncome - previousExpenses;
  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const flow = buildCashflow(periodTransactions, currentStart, periodEnd, period.days);
  const distribution = buildDistribution(periodTransactions, currentStart);

  if (accounts.length === 0) {
    return (
      <main className="mx-auto flex min-h-[calc(100dvh-68px)] max-w-5xl items-center justify-center px-4 py-8 sm:px-8">
        <section className="surface-card w-full max-w-2xl p-5 sm:p-8">
          <div className="flex items-center gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Wallet size={22} /></div>
            <div>
              <p className="text-sm text-primary">Primeiro passo</p>
              <h1 className="mt-1 text-xl font-semibold sm:text-2xl">Adicione sua primeira conta</h1>
            </div>
          </div>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--muted)]">
            Cadastre uma conta ou carteira para acompanhar seu saldo e registrar movimentações. Você pode começar com saldo zero.
          </p>
          <FormMessage error={params.error} created={params.created} />
          <form action={createAccount} className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="space-y-2 text-sm sm:col-span-2">
              Nome da conta
              <input name="name" required minLength={2} maxLength={60} placeholder="Ex.: Conta principal" className={inputClass} />
            </label>
            <label className="space-y-2 text-sm">
              Tipo
              <AccountTypeSelect />
            </label>
            <label className="space-y-2 text-sm">
              Saldo inicial
              <input name="initialBalance" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" placeholder="0,00" defaultValue="0,00" className={inputClass} />
            </label>
            <SubmitButton pendingText="Criando conta..." className="finance-primary-action inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold sm:col-span-2">
              <Plus size={17} /> Criar conta
            </SubmitButton>
          </form>
          <form action={logout} className="mt-4 text-center">
            <SubmitButton pendingText="Saindo..." className="text-xs text-[var(--muted)] hover:text-foreground">Sair da conta</SubmitButton>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pb-8 pt-6 sm:px-7 sm:pt-8 xl:px-10">
      <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">Seu resumo financeiro</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">
            Olá, {session.user.name?.split(" ")[0] ?? "por aqui"}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Uma visão simples do que está acontecendo com seu dinheiro.</p>
        </div>
        <div className="flex flex-col gap-2 min-[420px]:flex-row sm:items-center">
          <form action="/dashboard" method="get" className="flex min-w-0 items-center gap-2">
            <label className="sr-only" htmlFor="dashboard-period">Período do resumo</label>
            <div className="flex h-10 min-w-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--muted)]">
              <CalendarDays size={15} className="shrink-0" />
              <select id="dashboard-period" name="period" defaultValue={period.key} className="min-w-0 bg-transparent text-xs text-foreground outline-none">
                {periodOptions.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}
              </select>
            </div>
            <NavigationSubmitButton pendingText="Atualizando..." className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-3 text-xs font-medium transition-colors hover:bg-[var(--surface-strong)]">Aplicar</NavigationSubmitButton>
          </form>
          <Link href="/transactions?action=new" className="finance-primary-action inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold">
            <Plus size={16} /> Nova transação
          </Link>
        </div>
      </header>

      <FormMessage error={params.error} created={params.created} />

      <section aria-label="Indicadores financeiros" className="grid gap-3 min-[520px]:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Saldo total" value={formatCents(totalBalance)} icon={<Wallet size={17} />} detail={`${activeAccounts.length} conta${activeAccounts.length === 1 ? "" : "s"} ativa${activeAccounts.length === 1 ? "" : "s"}`} />
        <MetricCard title="Receitas" value={formatCents(income)} icon={<ArrowDownLeft size={17} />} detail={comparison(income, previousIncome)} positive />
        <MetricCard title="Despesas" value={formatCents(expenses)} icon={<ArrowUpRight size={17} />} detail={comparison(expenses, previousExpenses)} />
        <MetricCard title="Economia no período" value={formatCents(savings)} icon={<Wallet size={17} />} detail={comparison(savings, previousSavings)} positive={savings >= BigInt(0)} />
      </section>

      <section className="mt-5 grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.9fr)] sm:mt-6 sm:gap-5">
        <article className="surface-card min-w-0 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Fluxo de caixa</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">Receitas e despesas ao longo do período selecionado</p>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-[var(--muted)]">
              <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#7880df]" />Receitas</span>
              <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#d77d94]" />Despesas</span>
            </div>
          </div>
          <CashflowChart data={flow} />
        </article>
        <article className="surface-card min-w-0 p-4 sm:p-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold">Despesas por categoria</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">Distribuição no período selecionado</p>
          </div>
          <ExpenseBreakdownChart data={distribution} />
        </article>
      </section>

      <section className="mt-5 grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)] sm:mt-6 sm:gap-5">
        <article className="surface-card min-w-0 p-4 sm:p-5">
          <header className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Atividade recente</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">Seus últimos lançamentos</p>
            </div>
            <Link href="/transactions" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">Ver todas <ArrowRight size={13} /></Link>
          </header>
          {recentTransactions.length === 0 ? (
            <EmptyMessage title="Ainda sem transações" description="Adicione seu primeiro lançamento para acompanhar a atividade." />
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {recentTransactions.map((transaction) => (
                <div key={transaction.id} className="flex min-w-0 items-center gap-3 py-3">
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${transaction.type === "INCOME" ? "bg-positive/10 text-positive" : "bg-danger/10 text-danger"}`}>
                    {transaction.type === "INCOME" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{transaction.description}</p>
                    <p className="mt-1 truncate text-[11px] text-[var(--muted)]">
                      {transaction.category?.name ?? "Sem categoria"} · {transaction.account.name} · {formatDate(transaction.transactionDate)}
                      {transaction.status === "PENDING" ? " · Pendente" : ""}
                    </p>
                  </div>
                  <p className={`shrink-0 text-right text-xs font-semibold sm:text-sm ${transaction.type === "INCOME" ? "text-positive" : "text-foreground"}`}>
                    {transaction.type === "EXPENSE" ? "− " : "+ "}{formatCents(transaction.amountCents)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="surface-card min-w-0 p-4 sm:p-5">
          <header className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Seu planejamento</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">Orçamentos e metas ativos</p>
            </div>
            <Link href="/budgets" aria-label="Abrir orçamentos e metas" className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--surface-strong)]"><ArrowRight size={16} /></Link>
          </header>
          {budgets.length === 0 && goals.length === 0 ? (
            <EmptyMessage title="Sem planos ativos" description="Seus orçamentos e objetivos aparecerão aqui." />
          ) : (
            <div className="space-y-4">
              {budgets.map((budget) => {
                const limit = budget.categories.reduce((sum, category) => sum + category.plannedCents, BigInt(0));
                return (
                  <div key={budget.id}>
                    <div className="flex justify-between gap-3 text-xs">
                      <span className="truncate font-medium">{budget.name}</span>
                      <span className="shrink-0 text-[var(--muted)]">Limite {formatCents(limit)}</span>
                    </div>
                    <p className="mt-1 text-[10px] text-[var(--muted)]">{budget.categories.length} categorias no orçamento</p>
                  </div>
                );
              })}
              {goals.map((goal) => {
                const percentage = goal.targetCents > BigInt(0)
                  ? Math.min(100, Number((goal.currentCents * BigInt(100)) / goal.targetCents))
                  : 0;
                return (
                  <div key={goal.id}>
                    <div className="flex justify-between gap-3 text-xs">
                      <span className="truncate font-medium">{goal.name}</span>
                      <span className="shrink-0 text-[var(--muted)]">{percentage}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-strong)]">
                      <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${percentage}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </section>
    </main>
  );
}

function MetricCard({
  title,
  value,
  icon,
  detail,
  positive,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  detail: string;
  positive?: boolean;
}) {
  return (
    <article className="surface-card min-w-0 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-[var(--muted)]">{title}</p>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-strong)] text-[var(--muted)]">{icon}</span>
      </div>
      <p className="mt-4 break-words text-xl font-semibold tracking-tight tabular-nums sm:text-[25px]">{value}</p>
      <p className={`mt-2 min-h-4 truncate text-[10px] ${positive ? "text-positive" : "text-[var(--muted)]"}`}>{detail}</p>
    </article>
  );
}

function comparison(current: bigint, previous: bigint) {
  if (previous === BigInt(0)) return current === BigInt(0) ? "Sem movimentações" : "Sem período anterior para comparar";
  const difference = Number(((current - previous) * BigInt(100)) / (previous < BigInt(0) ? -previous : previous));
  const sign = difference > 0 ? "+" : "";
  return `${sign}${difference}% em relação ao período anterior`;
}

function buildCashflow(
  transactions: { type: string; amountCents: bigint; transactionDate: Date }[],
  start: Date,
  end: Date,
  days: number,
): CashflowPoint[] {
  const monthly = days > 90;
  const buckets = new Map<string, CashflowPoint>();
  const cursor = new Date(start);
  if (monthly) cursor.setUTCDate(1);
  else cursor.setUTCHours(0, 0, 0, 0);

  while (cursor < end) {
    const key = monthly
      ? `${cursor.getUTCFullYear()}-${cursor.getUTCMonth()}`
      : `${cursor.getUTCFullYear()}-${cursor.getUTCMonth()}-${cursor.getUTCDate()}`;
    const label = monthly
      ? new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" }).format(cursor)
      : new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: days <= 7 ? undefined : "short", timeZone: "UTC" }).format(cursor);
    buckets.set(key, { label, income: 0, expenses: 0 });
    if (monthly) cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    else cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  for (const transaction of transactions) {
    if (transaction.transactionDate < start || transaction.transactionDate >= end) continue;
    const date = transaction.transactionDate;
    const key = monthly
      ? `${date.getUTCFullYear()}-${date.getUTCMonth()}`
      : `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
    const bucket = buckets.get(key);
    if (!bucket) continue;
    if (transaction.type === "INCOME") bucket.income += Number(transaction.amountCents);
    else if (transaction.type === "EXPENSE") bucket.expenses += Number(transaction.amountCents);
  }
  return [...buckets.values()];
}

function buildDistribution(
  transactions: {
    type: string;
    amountCents: bigint;
    transactionDate: Date;
    category: { name: string; color: string } | null;
  }[],
  start: Date,
): CategorySlice[] {
  const palette = ["#7d84dc", "#51a892", "#d38b65", "#b08fcf", "#718da8", "#cf7892"];
  const categories = new Map<string, CategorySlice>();
  for (const transaction of transactions) {
    if (transaction.type !== "EXPENSE" || transaction.transactionDate < start) continue;
    const name = transaction.category?.name ?? "Sem categoria";
    const existing = categories.get(name);
    if (existing) existing.cents += Number(transaction.amountCents);
    else {
      categories.set(name, {
        name,
        cents: Number(transaction.amountCents),
        color: transaction.category?.color ?? palette[categories.size % palette.length],
      });
    }
  }
  return [...categories.values()].sort((a, b) => b.cents - a.cents);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    timeZone: "America/Sao_Paulo",
  }).format(date);
}

function FormMessage({ error, created }: { error?: string; created?: string }) {
  if (error === "invalid-account") return <p role="alert" className="mt-4 rounded-lg border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">Confira os dados da conta e o valor informado.</p>;
  if (created === "account") return <p role="status" className="mt-4 rounded-lg border border-positive/20 bg-positive/10 px-3 py-2 text-sm text-positive">Conta criada.</p>;
  return null;
}

function EmptyMessage({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--border)] px-4 py-7 text-center">
      <p className="text-sm font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-[var(--muted)]">{description}</p>
    </div>
  );
}

function AccountTypeSelect() {
  return (
    <select name="type" className={inputClass} defaultValue="CHECKING">
      <option value="CHECKING">Conta corrente</option>
      <option value="SAVINGS">Poupança</option>
      <option value="WALLET">Carteira</option>
      <option value="CASH">Dinheiro</option>
      <option value="DIGITAL">Conta digital</option>
      <option value="INVESTMENT">Investimentos</option>
      <option value="OTHER">Outra</option>
    </select>
  );
}

const inputClass = "h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-foreground outline-none transition-colors focus:border-primary/70";
