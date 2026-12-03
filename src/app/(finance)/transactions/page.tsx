import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Plus, Search } from "lucide-react";
import { TransactionType } from "@prisma/client";
import { auth } from "@/auth";
import { ConfirmDeleteButton } from "@/components/finance/confirm-delete-button";
import { FinancePageBoundary } from "@/components/finance/page-boundary";
import { NavigationSubmitButton } from "@/components/finance/submit-button";
import { TransactionEditForm, TransactionEntryForm } from "@/components/finance/transaction-entry-form";
import { formatCents } from "@/lib/finance/money";
import { prisma } from "@/lib/prisma";
import { deleteTransaction } from "../dashboard/actions";

type Params = Promise<{
  q?: string;
  type?: string;
  category?: string;
  from?: string;
  to?: string;
  sort?: string;
  page?: string;
  action?: string;
  created?: string;
  updated?: string;
  deleted?: string;
  error?: string;
}>;

export default function TransactionsPage({ searchParams }: { searchParams: Params }) {
  return (
    <FinancePageBoundary>
      <TransactionsContent searchParams={searchParams} />
    </FinancePageBoundary>
  );
}

async function TransactionsContent({ searchParams }: { searchParams: Params }) {
  const session = await auth();
  const params = await searchParams;
  const userId = session!.user!.id!;
  const query = params.q?.trim().slice(0, 100) ?? "";
  const from = parseDate(params.from);
  const to = parseDate(params.to);
  const requestedPage = Number(params.page);
  const safeRequestedPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const pageSize = 50;
  const type: TransactionType | undefined = params.type === "INCOME"
    ? "INCOME"
    : params.type === "EXPENSE"
      ? "EXPENSE"
      : undefined;
  const sort = params.sort === "oldest"
    ? { transactionDate: "asc" as const }
    : params.sort === "amountAsc"
      ? { amountCents: "asc" as const }
      : params.sort === "amountDesc"
        ? { amountCents: "desc" as const }
        : { transactionDate: "desc" as const };

  const where = {
    userId,
    status: { not: "CANCELLED" as const },
    ...(type ? { type } : {}),
    ...(params.category ? { categoryId: params.category } : {}),
    ...(query ? { description: { contains: query, mode: "insensitive" as const } } : {}),
    ...(from || to ? {
      transactionDate: {
        ...(from ? { gte: from } : {}),
        ...(to ? { lt: nextDay(to) } : {}),
      },
    } : {}),
  };

  const [categories, allAccounts, total] = await Promise.all([
    prisma.category.findMany({
      where: { userId, type: { in: ["INCOME", "EXPENSE"] } },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      select: { id: true, name: true, type: true },
    }),
    prisma.account.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, isArchived: true },
    }),
    prisma.transaction.count({ where }),
  ] as const);
  const page = Math.min(safeRequestedPage, Math.max(1, Math.ceil(total / pageSize)));
  const transactions = await prisma.transaction.findMany({
    where,
    orderBy: sort,
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      accountId: true,
      categoryId: true,
      description: true,
      amountCents: true,
      type: true,
      status: true,
      transactionDate: true,
      account: { select: { name: true } },
      destination: { select: { name: true } },
      category: { select: { name: true } },
    },
  });
  const accounts = allAccounts.filter((account) => !account.isArchived);

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pb-10 pt-6 sm:px-7 sm:pt-8 xl:px-10">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">Movimentações financeiras</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Transações</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{total} lançamento{total === 1 ? "" : "s"} encontrado{total === 1 ? "" : "s"}</p>
        </div>
        <a href="#new-transaction" className="finance-primary-action inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold">
          <Plus size={16} /> Adicionar transação
        </a>
      </header>

      {params.error && <p role="alert" className="mb-4 rounded-lg border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">{transactionError(params.error)}</p>}
      {params.created === "transaction" && <p role="status" className="mb-4 rounded-lg border border-positive/20 bg-positive/10 px-3 py-2 text-sm text-positive">Transação registrada.</p>}
      {params.updated === "transaction" && <p role="status" className="mb-4 rounded-lg border border-positive/20 bg-positive/10 px-3 py-2 text-sm text-positive">Transação atualizada.</p>}
      {params.deleted === "transaction" && <p role="status" className="mb-4 rounded-lg border border-positive/20 bg-positive/10 px-3 py-2 text-sm text-positive">Transação excluída.</p>}

      <form method="get" className="mb-4 grid gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(110px,0.7fr))_repeat(2,minmax(130px,0.8fr))_auto] xl:items-center">
        <label className="relative min-w-0">
          <span className="sr-only">Buscar descrição</span>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input name="q" defaultValue={query} placeholder="Buscar transação" className={`${inputClass} pl-9`} />
        </label>
        <label>
          <span className="sr-only">Filtrar por tipo</span>
          <select name="type" defaultValue={type ?? ""} className={inputClass}>
            <option value="">Todos os tipos</option>
            <option value="INCOME">Receitas</option>
            <option value="EXPENSE">Despesas</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Filtrar por categoria</span>
          <select name="category" defaultValue={params.category ?? ""} className={inputClass}>
            <option value="">Todas as categorias</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Ordenar transações</span>
          <select name="sort" defaultValue={params.sort ?? "recent"} className={inputClass}>
            <option value="recent">Mais recentes</option>
            <option value="oldest">Mais antigas</option>
            <option value="amountDesc">Maior valor</option>
            <option value="amountAsc">Menor valor</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Data inicial</span>
          <input type="date" name="from" aria-label="De" defaultValue={params.from} className={inputClass} />
        </label>
        <label>
          <span className="sr-only">Data final</span>
          <input type="date" name="to" aria-label="Até" defaultValue={params.to} className={inputClass} />
        </label>
        <NavigationSubmitButton pendingText="Filtrando..." className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm font-medium hover:bg-[var(--surface-strong)]">Filtrar</NavigationSubmitButton>
      </form>

      <section className="surface-card overflow-hidden">
        <div className="hidden grid-cols-[minmax(180px,1.4fr)_minmax(120px,0.8fr)_minmax(110px,0.7fr)_minmax(120px,0.8fr)_minmax(120px,0.7fr)] gap-4 border-b border-[var(--border)] px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)] md:grid">
          <span>Descrição</span><span>Categoria</span><span>Data</span><span>Conta</span><span className="text-right">Valor</span>
        </div>
        {transactions.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-[var(--surface-strong)] text-[var(--muted)]"><ArrowLeftRight size={19} /></span>
            <h2 className="mt-4 text-sm font-semibold">{query || type || params.category ? "Nenhuma transação encontrada" : "Sua atividade começa aqui"}</h2>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-[var(--muted)]">
              {query || type || params.category ? "Tente ajustar os filtros de busca." : "Quando você registrar um lançamento, ele aparecerá nesta lista."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {transactions.map((transaction) => (
              <article key={transaction.id} className="space-y-3 px-4 py-4 sm:px-5">
                <div className="grid min-w-0 gap-2 md:grid-cols-[minmax(180px,1.4fr)_minmax(120px,0.8fr)_minmax(110px,0.7fr)_minmax(120px,0.8fr)_minmax(120px,0.7fr)] md:items-center md:gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${transaction.type === "TRANSFER" ? "bg-primary/10 text-primary" : transaction.type === "INCOME" ? "bg-positive/10 text-positive" : "bg-danger/10 text-danger"}`}>
                      {transaction.type === "TRANSFER"
                        ? <ArrowLeftRight size={16} />
                        : transaction.type === "INCOME"
                          ? <ArrowDownLeft size={16} />
                          : <ArrowUpRight size={16} />}
                    </span>
                    <span className="truncate text-sm font-medium">{transaction.description}</span>
                  </div>
                  <p className="truncate pl-12 text-xs text-[var(--muted)] md:pl-0">
                    {transaction.type === "TRANSFER" ? `Para ${transaction.destination?.name ?? "outra conta"}` : transaction.category?.name ?? "Sem categoria"}
                  </p>
                  <p className="pl-12 text-xs text-[var(--muted)] md:pl-0">{formatDate(transaction.transactionDate)}</p>
                  <p className="truncate pl-12 text-xs text-[var(--muted)] md:pl-0">{transaction.account.name}{transaction.status === "PENDING" ? " · Pendente" : ""}</p>
                  <p className={`pl-12 text-sm font-semibold tabular-nums md:pl-0 md:text-right ${transaction.type === "INCOME" ? "text-positive" : ""}`}>
                    {transaction.type === "TRANSFER" ? "" : transaction.type === "EXPENSE" ? "− " : "+ "}{formatCents(transaction.amountCents)}
                  </p>
                </div>
                <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-3 sm:flex-row sm:items-start sm:justify-end">
                  <div className="w-full sm:max-w-3xl">
                    {transaction.type === "TRANSFER" ? (
                      <p className="py-2 text-xs text-[var(--muted)]">Transferências não são editáveis por este formulário.</p>
                    ) : (
                      <TransactionEditForm
                        transaction={transaction}
                        accounts={[
                          ...accounts,
                          ...allAccounts.filter((account) => account.isArchived && account.id === transaction.accountId),
                        ]}
                        categories={categories}
                      />
                    )}
                  </div>
                  <form action={deleteTransaction} className="shrink-0">
                    <input type="hidden" name="transactionId" value={transaction.id} />
                    <ConfirmDeleteButton
                      message={`Excluir a transação "${transaction.description}"?`}
                      className="h-9 w-full rounded-lg border border-danger/25 px-3 text-xs font-medium text-danger hover:bg-danger/10 sm:w-auto"
                    >
                      Excluir
                    </ConfirmDeleteButton>
                  </form>
                </div>
              </article>
            ))}
          </div>
        )}
        {total > pageSize && (
          <nav aria-label="Paginação das transações" className="flex items-center justify-between gap-3 border-t border-[var(--border)] px-4 py-3 sm:px-5">
            <p className="text-xs text-[var(--muted)]">
              {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)} de {total}
            </p>
            <div className="flex gap-2">
              {page > 1 && <Link href={pageHref(params, page - 1)} className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs hover:bg-[var(--surface-strong)]">Anterior</Link>}
              {page * pageSize < total && <Link href={pageHref(params, page + 1)} className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs hover:bg-[var(--surface-strong)]">Próxima</Link>}
            </div>
          </nav>
        )}
      </section>

      <details id="new-transaction" open={params.action === "new"} className="surface-card mt-5 overflow-hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-primary sm:px-5">
          <Plus size={17} /> Registrar lançamento
        </summary>
        <TransactionEntryForm accounts={accounts} categories={categories} />
      </details>
      {accounts.length === 0 && <p className="mt-3 text-xs text-[var(--muted)]">Cadastre uma conta em <Link href="/accounts" className="text-primary underline">Contas e cartões</Link> para poder lançar transações.</p>}
    </main>
  );
}

function transactionError(error: string) {
  if (error === "missing-transaction") return "A transação não existe mais ou não pode ser alterada.";
  if (error === "invalid-account") return "A conta selecionada não está disponível.";
  if (error === "invalid-category") return "A categoria não corresponde ao tipo de transação.";
  return "Confira os dados. O valor deve ser positivo e ter até duas casas decimais.";
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(date);
}

function parseDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 3));
  return date.toISOString().slice(0, 10) === value ? date : undefined;
}

function nextDay(date: Date) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + 1);
  return next;
}

function pageHref(
  params: Awaited<Params>,
  page: number,
) {
  const query = new URLSearchParams();
  for (const key of ["q", "type", "category", "from", "to", "sort"] as const) {
    const value = params[key];
    if (value) query.set(key, value);
  }
  query.set("page", String(page));
  return `/transactions?${query.toString()}`;
}

const inputClass = "h-10 w-full rounded-lg border border-[var(--border)] bg-background px-3 text-sm text-foreground outline-none focus:border-primary/70";
