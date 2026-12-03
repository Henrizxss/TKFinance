import Link from "next/link";
import { ArrowUpRight, CalendarRange, Plus, Target } from "lucide-react";
import { auth } from "@/auth";
import { ConfirmDeleteButton } from "@/components/finance/confirm-delete-button";
import { FinancePageBoundary } from "@/components/finance/page-boundary";
import { SubmitButton } from "@/components/finance/submit-button";
import { formatCents } from "@/lib/finance/money";
import { prisma } from "@/lib/prisma";
import {
  addGoalContribution,
  createBudget,
  createGoal,
  deleteBudget,
  deleteGoal,
  updateBudget,
  updateGoal,
} from "../dashboard/actions";

type Params = Promise<{
  created?: string;
  updated?: string;
  deleted?: string;
  error?: string;
}>;

export default function BudgetsPage({ searchParams }: { searchParams: Params }) {
  return (
    <FinancePageBoundary>
      <BudgetsContent searchParams={searchParams} />
    </FinancePageBoundary>
  );
}

async function BudgetsContent({ searchParams }: { searchParams: Params }) {
  const session = await auth();
  const userId = session!.user!.id!;
  const params = await searchParams;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);

  const [budgets, goals, categories] = await Promise.all([
    prisma.budget.findMany({
      where: { userId },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      take: 12,
      include: {
        categories: {
          orderBy: { category: { name: "asc" } },
          select: {
            plannedCents: true,
            category: { select: { id: true, name: true, color: true } },
          },
        },
      },
    }),
    prisma.financialGoal.findMany({
      where: { userId, status: { not: "CANCELLED" } },
      orderBy: [{ targetDate: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        description: true,
        targetCents: true,
        currentCents: true,
        targetDate: true,
        color: true,
        status: true,
      },
    }),
    prisma.category.findMany({
      where: { userId, type: "EXPENSE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  const budgetSpending = await loadBudgetSpending(userId, budgets, year, month);
  const monthOptions = Array.from({ length: 12 }, (_, index) => index + 1);

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pb-10 pt-6 sm:px-7 sm:pt-8 xl:px-10">
      <header className="mb-6">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">Planejamento financeiro</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Orçamentos e metas</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Defina limites mensais e acompanhe seus objetivos.</p>
      </header>

      {params.error && <Notice tone="danger">{budgetError(params.error)}</Notice>}
      {params.created && <Notice tone="positive">{budgetSuccess(params.created)}</Notice>}
      {params.updated && <Notice tone="positive">{budgetSuccess(params.updated, true)}</Notice>}
      {params.deleted && <Notice tone="positive">{budgetSuccess(params.deleted, false, true)}</Notice>}

      <section className="surface-card overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold">Orçamentos por categoria</h2>
            <p className="mt-1 text-xs capitalize text-[var(--muted)]">Despesas confirmadas em cada mês</p>
          </div>
          <CalendarRange size={18} className="text-[var(--muted)]" />
        </header>
        {budgets.length === 0 ? (
          <Empty title="Nenhum orçamento cadastrado" text="Crie um planejamento mensal e defina limites para suas categorias de despesa." />
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {budgets.map((budget) => (
              <section key={budget.id} className="p-4 sm:p-5">
                <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold">{budget.name}</h3>
                  <p className="text-xs capitalize text-[var(--muted)]">
                    {new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })
                      .format(new Date(Date.UTC(budget.year, budget.month - 1, 1)))}
                  </p>
                </header>
                {budget.categories.length === 0 ? (
                  <p className="text-xs text-[var(--muted)]">Este orçamento ainda não tem limites por categoria.</p>
                ) : (
                  <div className="space-y-4">
                    {budget.categories.map((entry) => {
                      const spent = budgetSpending.get(spendingKey(budget.year, budget.month, entry.category.id)) ?? BigInt(0);
                      const percent = entry.plannedCents > BigInt(0)
                        ? Math.min(100, Number((spent * BigInt(100)) / entry.plannedCents))
                        : 0;
                      const isOver = spent > entry.plannedCents;
                      return (
                        <div key={entry.category.id}>
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="flex min-w-0 items-center gap-2 font-medium">
                              <i className="size-2 shrink-0 rounded-full" style={{ backgroundColor: entry.category.color }} />
                              <span className="truncate">{entry.category.name}</span>
                            </span>
                            <span className="text-[var(--muted)]">{formatCents(spent)} <span className="px-1">/</span> {formatCents(entry.plannedCents)}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-strong)]">
                            <div className={`h-full rounded-full transition-[width] duration-500 ${isOver ? "bg-danger" : "bg-primary"}`} style={{ width: `${percent}%` }} />
                          </div>
                          {isOver && <p className="mt-1 text-[10px] text-danger">Limite ultrapassado em {formatCents(spent - entry.plannedCents)}.</p>}
                        </div>
                      );
                    })}
                  </div>
                )}
                <details className="mt-4 border-t border-[var(--border)] pt-3">
                  <summary className="cursor-pointer text-xs font-medium text-primary">Editar orçamento</summary>
                  <BudgetForm
                    budget={budget}
                    categories={categories}
                    months={monthOptions}
                    defaultYear={year}
                    defaultMonth={month}
                  />
                </details>
                <form action={deleteBudget} className="mt-2">
                  <input type="hidden" name="budgetId" value={budget.id} />
                  <ConfirmDeleteButton
                    message={`Excluir o orçamento "${budget.name}"?`}
                    className="h-9 rounded-lg border border-danger/25 px-3 text-xs font-medium text-danger hover:bg-danger/10"
                  >
                    Excluir orçamento
                  </ConfirmDeleteButton>
                </form>
              </section>
            ))}
          </div>
        )}
      </section>

      <details className="surface-card mt-4 overflow-hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-primary sm:px-5">
          <Plus size={16} /> Criar orçamento mensal
        </summary>
        <BudgetForm categories={categories} months={monthOptions} defaultYear={year} defaultMonth={month} />
      </details>
      {categories.length === 0 && (
        <p className="mt-3 text-xs text-[var(--muted)]">
          Cadastre primeiro uma categoria de despesa em <Link href="/categories" className="text-primary underline">Categorias</Link>.
        </p>
      )}

      <section className="surface-card mt-5 overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold">Metas financeiras</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">Registre contribuições e acompanhe cada objetivo.</p>
          </div>
          <Target size={18} className="text-[var(--muted)]" />
        </header>
        {goals.length === 0 ? (
          <Empty title="Nenhuma meta cadastrada" text="Crie uma meta para acompanhar seu progresso de economia." />
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
            {goals.map((goal) => {
              const percent = goal.targetCents > BigInt(0)
                ? Math.min(100, Number((goal.currentCents * BigInt(100)) / goal.targetCents))
                : 0;
              return (
                <article key={goal.id} className="rounded-xl border border-[var(--border)] bg-background p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Target size={17} /></span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-medium">{goal.name}</h3>
                      <p className="mt-1 line-clamp-2 text-[11px] text-[var(--muted)]">{goal.description || "Meta financeira"}</p>
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold">{formatCents(goal.currentCents)}</span>
                    <span className="text-[var(--muted)]">de {formatCents(goal.targetCents)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-strong)]">
                    <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${percent}%`, backgroundColor: goal.color }} />
                  </div>
                  <div className="mt-2 flex justify-between text-[10px] text-[var(--muted)]">
                    <span>{percent}% concluído · {goal.status === "COMPLETED" ? "Concluída" : "Em andamento"}</span>
                    <span>{goal.targetDate ? `Meta ${new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(goal.targetDate)}` : "Sem data limite"}</span>
                  </div>
                  {goal.status === "ACTIVE" && (
                    <form action={addGoalContribution} className="mt-4 grid gap-2 border-t border-[var(--border)] pt-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                      <input type="hidden" name="goalId" value={goal.id} />
                      <label className="space-y-1 text-[10px] text-[var(--muted)]">
                        Contribuição
                        <input name="amount" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" placeholder="0,00" className={inputClass} />
                      </label>
                      <label className="space-y-1 text-[10px] text-[var(--muted)]">
                        Observação
                        <input name="note" maxLength={100} placeholder="Opcional" className={inputClass} />
                      </label>
                      <SubmitButton pendingText="Adicionando..." className="h-10 self-end rounded-lg border border-[var(--border)] px-3 text-xs font-medium hover:bg-[var(--surface-strong)]">Adicionar</SubmitButton>
                    </form>
                  )}
                  <details className="mt-3 border-t border-[var(--border)] pt-3">
                    <summary className="cursor-pointer text-xs font-medium text-primary">Editar meta</summary>
                    <GoalForm goal={goal} />
                  </details>
                  <form action={deleteGoal} className="mt-2">
                    <input type="hidden" name="goalId" value={goal.id} />
                    <ConfirmDeleteButton
                      message={`Excluir a meta "${goal.name}" e seu histórico de contribuições?`}
                      className="h-9 w-full rounded-lg border border-danger/25 px-3 text-xs font-medium text-danger hover:bg-danger/10"
                    >
                      Excluir meta
                    </ConfirmDeleteButton>
                  </form>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <details className="surface-card mt-4 overflow-hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-primary sm:px-5">
          <Plus size={16} /> Criar meta financeira
        </summary>
        <GoalForm />
      </details>
      <p className="mt-4 text-xs text-[var(--muted)]">Precisa organizar suas categorias? <Link href="/categories" className="text-primary underline">Acesse categorias</Link>.</p>
    </main>
  );
}

function BudgetForm({
  budget,
  categories,
  months,
  defaultYear,
  defaultMonth,
}: {
  budget?: {
    id: string;
    name: string;
    year: number;
    month: number;
    categories: { category: { id: string }; plannedCents: bigint }[];
  };
  categories: { id: string; name: string }[];
  months: number[];
  defaultYear: number;
  defaultMonth: number;
}) {
  const action = budget ? updateBudget : createBudget;
  const limits = new Map(budget?.categories.map((entry) => [entry.category.id, entry.plannedCents]));
  return (
    <form action={action} className="grid gap-4 border-t border-[var(--border)] p-4 sm:p-5">
      {budget && <input type="hidden" name="budgetId" value={budget.id} />}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px_140px]">
        <label className="space-y-2 text-xs">
          Nome do orçamento
          <input name="name" required minLength={2} maxLength={60} defaultValue={budget?.name ?? "Orçamento mensal"} placeholder="Ex.: Planejamento de junho" className={inputClass} />
        </label>
        <label className="space-y-2 text-xs">
          Ano
          <input name="year" type="number" min="2000" max="2100" required defaultValue={budget?.year ?? defaultYear} className={inputClass} />
        </label>
        <label className="space-y-2 text-xs">
          Mês
          <select name="month" defaultValue={budget?.month ?? defaultMonth} className={inputClass}>
            {months.map((value) => <option key={value} value={value}>{new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2025, value - 1, 1)))}</option>)}
          </select>
        </label>
      </div>
      <fieldset className="space-y-3">
        <legend className="mb-2 text-xs font-medium">Limites por categoria</legend>
        {categories.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">Cadastre uma categoria de despesa antes de criar um orçamento.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <label key={category.id} className="space-y-2 text-xs">
                {category.name}
                <LimitInput categoryId={category.id} value={limits.get(category.id)} />
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <SubmitButton disabled={categories.length === 0} pendingText={budget ? "Salvando orçamento..." : "Criando orçamento..."} className="finance-primary-action inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50">
        {budget ? "Salvar orçamento" : "Criar orçamento"}
      </SubmitButton>
    </form>
  );
}

function LimitInput({ categoryId, value }: { categoryId: string; value?: bigint }) {
  return (
    <input
      name={`limit_${categoryId}`}
      inputMode="decimal"
      pattern="[0-9]+([.,][0-9]{1,2})?"
      defaultValue={value === undefined ? "" : centsInput(value)}
      placeholder="Deixe vazio para ignorar"
      className={inputClass}
    />
  );
}

function GoalForm({
  goal,
}: {
  goal?: {
    id: string;
    name: string;
    description: string | null;
    targetCents: bigint;
    targetDate: Date | null;
    color: string;
  };
}) {
  const action = goal ? updateGoal : createGoal;
  return (
    <form action={action} className="grid gap-4 border-t border-[var(--border)] p-4 sm:grid-cols-2 sm:p-5">
      {goal && <input type="hidden" name="goalId" value={goal.id} />}
      <label className="space-y-2 text-xs">
        Nome da meta
        <input name="name" required minLength={2} maxLength={60} defaultValue={goal?.name} placeholder="Ex.: Reserva de emergência" className={inputClass} />
      </label>
      <label className="space-y-2 text-xs">
        Valor desejado
        <input name="target" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue={goal ? centsInput(goal.targetCents) : ""} placeholder="0,00" className={inputClass} />
      </label>
      <label className="space-y-2 text-xs">
        Data desejada (opcional)
        <input name="targetDate" type="date" defaultValue={goal?.targetDate?.toISOString().slice(0, 10)} className={inputClass} />
      </label>
      <label className="space-y-2 text-xs">
        Cor
        <input name="color" type="color" defaultValue={goal?.color ?? "#7c8cff"} className="h-10 w-full rounded-lg border border-[var(--border)] bg-background p-1.5" />
      </label>
      <label className="space-y-2 text-xs sm:col-span-2">
        Descrição (opcional)
        <textarea name="description" maxLength={250} rows={2} defaultValue={goal?.description ?? ""} placeholder="Por que esta meta é importante para você?" className={`${inputClass} h-auto py-2`} />
      </label>
      <SubmitButton pendingText={goal ? "Salvando meta..." : "Criando meta..."} className="finance-primary-action inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold sm:col-span-2">
        {goal ? "Salvar alterações" : "Criar meta"}
      </SubmitButton>
    </form>
  );
}

async function loadBudgetSpending(
  userId: string,
  budgets: { year: number; month: number }[],
  currentYear: number,
  currentMonth: number,
) {
  const first = budgets.length
    ? budgets.reduce((earliest, budget) => (
      budget.year < earliest.year || (budget.year === earliest.year && budget.month < earliest.month)
        ? budget
        : earliest
    ), budgets[0])
    : { year: currentYear, month: currentMonth };
  const last = budgets.length
    ? budgets.reduce((latest, budget) => (
      budget.year > latest.year || (budget.year === latest.year && budget.month > latest.month)
        ? budget
        : latest
    ), budgets[0])
    : { year: currentYear, month: currentMonth };
  const start = new Date(Date.UTC(first.year, first.month - 1, 1, 3));
  const end = new Date(Date.UTC(last.year, last.month, 1, 3));
  const rows = await prisma.transaction.findMany({
    where: {
      userId,
      type: "EXPENSE",
      status: "CONFIRMED",
      transactionDate: { gte: start, lt: end },
    },
    select: { categoryId: true, amountCents: true, transactionDate: true },
  });
  const spending = new Map<string, bigint>();
  for (const row of rows) {
    if (!row.categoryId) continue;
    const key = spendingKey(row.transactionDate.getUTCFullYear(), row.transactionDate.getUTCMonth() + 1, row.categoryId);
    spending.set(key, (spending.get(key) ?? BigInt(0)) + row.amountCents);
  }
  return spending;
}

function spendingKey(year: number, month: number, categoryId: string) {
  return `${year}-${month}-${categoryId}`;
}

function centsInput(cents: bigint) {
  return `${cents / BigInt(100)}.${(cents % BigInt(100)).toString().padStart(2, "0")}`;
}

function budgetError(error: string) {
  if (error === "duplicate-budget") return "Já existe um orçamento para esse mês.";
  if (error === "missing-budget") return "Esse orçamento não existe mais ou não pode ser alterado.";
  if (error === "missing-goal") return "Essa meta não existe mais ou não pode ser alterada.";
  if (error === "invalid-goal") return "Confira o nome, o valor, a data e a cor da meta.";
  if (error === "invalid-contribution") return "Informe uma contribuição positiva com até duas casas decimais.";
  return "Confira o nome, mês e os limites positivos do orçamento.";
}

function budgetSuccess(value: string, updated = false, deleted = false) {
  if (value === "budget") return deleted ? "Orçamento excluído." : updated ? "Orçamento atualizado." : "Orçamento criado.";
  if (value === "goal") return deleted ? "Meta excluída." : updated ? "Meta atualizada." : "Meta criada.";
  if (value === "contribution") return "Contribuição adicionada à meta.";
  return "Alterações salvas.";
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="px-5 py-12 text-center">
      <span className="mx-auto flex size-10 items-center justify-center rounded-xl bg-[var(--surface-strong)] text-[var(--muted)]"><ArrowUpRight size={18} /></span>
      <h3 className="mt-3 text-sm font-medium">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-[var(--muted)]">{text}</p>
    </div>
  );
}

function Notice({ children, tone }: { children: string; tone: "danger" | "positive" }) {
  return (
    <p role={tone === "danger" ? "alert" : "status"} className={`mb-4 rounded-lg border px-3 py-2 text-sm ${tone === "danger" ? "border-danger/20 bg-danger/10 text-danger" : "border-positive/20 bg-positive/10 text-positive"}`}>
      {children}
    </p>
  );
}

const inputClass = "h-11 w-full rounded-lg border border-[var(--border)] bg-background px-3 text-sm text-foreground outline-none focus:border-primary/70";
