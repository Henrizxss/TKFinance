import { ArrowDownLeft, ArrowUpRight, ChartNoAxesCombined } from "lucide-react";
import { auth } from "@/auth";
import { FinancePageBoundary } from "@/components/finance/page-boundary";
import { CashflowChart, type CashflowPoint } from "@/components/finance/cashflow-chart";
import { ExpenseBreakdownChart, type CategorySlice } from "@/components/finance/expense-breakdown-chart";
import { formatCents } from "@/lib/finance/money";
import { prisma } from "@/lib/prisma";

export default function ReportsPage() {
  return (
    <FinancePageBoundary>
      <ReportsContent />
    </FinancePageBoundary>
  );
}

async function ReportsContent() {
  const session = await auth();
  const userId = session!.user!.id!;
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(1);
  start.setUTCMonth(start.getUTCMonth() - 11);

  const rows = await prisma.transaction.findMany({
    where: {
      userId,
      status: "CONFIRMED",
      transactionDate: { gte: start, lt: end },
      type: { in: ["INCOME", "EXPENSE"] },
    },
    orderBy: { transactionDate: "asc" },
    select: {
      type: true,
      amountCents: true,
      transactionDate: true,
      category: { select: { name: true, color: true } },
    },
  });
  const currentMonthStart = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
  const income = rows.filter((row) => row.type === "INCOME" && row.transactionDate >= currentMonthStart).reduce((sum, row) => sum + row.amountCents, BigInt(0));
  const expenses = rows.filter((row) => row.type === "EXPENSE" && row.transactionDate >= currentMonthStart).reduce((sum, row) => sum + row.amountCents, BigInt(0));
  const savings = income - expenses;
  const chartData = buildMonthlyFlow(rows, start);
  const categories = buildCategoryData(rows, currentMonthStart);

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pb-10 pt-6 sm:px-7 sm:pt-8 xl:px-10">
      <header className="mb-6">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">Análises pessoais</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Relatórios</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Entenda seu fluxo financeiro com os dados registrados.</p>
      </header>
      <section className="mb-5 grid gap-3 sm:grid-cols-3">
        <Metric label="Receitas no mês" value={formatCents(income)} icon={<ArrowDownLeft size={17} />} positive />
        <Metric label="Despesas no mês" value={formatCents(expenses)} icon={<ArrowUpRight size={17} />} />
        <Metric label="Saldo do período" value={formatCents(savings)} icon={<ChartNoAxesCombined size={17} />} positive={savings >= BigInt(0)} />
      </section>
      <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.8fr)]">
        <article className="surface-card min-w-0 p-4 sm:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold">Receitas e despesas</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">Evolução mensal dos últimos 12 meses</p>
          </div>
          <CashflowChart data={chartData} />
        </article>
        <article className="surface-card min-w-0 p-4 sm:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold">Gastos por categoria</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">Distribuição no mês atual</p>
          </div>
          <ExpenseBreakdownChart data={categories} />
        </article>
      </section>
      <p className="mt-4 text-[11px] text-[var(--muted)]">Os relatórios consideram apenas movimentações confirmadas. Transferências entre contas não são tratadas como receita ou despesa.</p>
    </main>
  );
}

function buildMonthlyFlow(rows: { type: string; amountCents: bigint; transactionDate: Date }[], start: Date): CashflowPoint[] {
  const months = new Map<string, CashflowPoint>();
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  for (let index = 0; index < 12; index += 1) {
    const key = `${cursor.getUTCFullYear()}-${cursor.getUTCMonth()}`;
    months.set(key, {
      label: new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" }).format(cursor),
      income: 0,
      expenses: 0,
    });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  for (const row of rows) {
    const key = `${row.transactionDate.getUTCFullYear()}-${row.transactionDate.getUTCMonth()}`;
    const month = months.get(key);
    if (!month) continue;
    if (row.type === "INCOME") month.income += Number(row.amountCents);
    else if (row.type === "EXPENSE") month.expenses += Number(row.amountCents);
  }
  return [...months.values()];
}

function buildCategoryData(rows: { type: string; amountCents: bigint; transactionDate: Date; category: { name: string; color: string } | null }[], start: Date): CategorySlice[] {
  const values = new Map<string, CategorySlice>();
  const colors = ["#7d84dc", "#51a892", "#d38b65", "#b08fcf", "#718da8", "#cf7892"];
  for (const row of rows) {
    if (row.type !== "EXPENSE" || row.transactionDate < start) continue;
    const name = row.category?.name ?? "Sem categoria";
    const item = values.get(name);
    if (item) item.cents += Number(row.amountCents);
    else values.set(name, { name, cents: Number(row.amountCents), color: row.category?.color ?? colors[values.size % colors.length] });
  }
  return [...values.values()].sort((a, b) => b.cents - a.cents);
}

function Metric({ label, value, icon, positive }: { label: string; value: string; icon: React.ReactNode; positive?: boolean }) {
  return <article className="surface-card flex items-center justify-between p-4 sm:p-5"><div><p className="text-xs text-[var(--muted)]">{label}</p><p className={`mt-2 text-xl font-semibold tabular-nums ${positive ? "text-positive" : ""}`}>{value}</p></div><span className="flex size-9 items-center justify-center rounded-xl bg-[var(--surface-strong)] text-[var(--muted)]">{icon}</span></article>;
}
