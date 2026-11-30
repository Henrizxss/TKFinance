import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CirclePlus,
  LayoutDashboard,
  LogOut,
  Plus,
  Wallet,
  WalletCards,
} from "lucide-react";
import { auth } from "@/auth";
import { formatCents } from "@/lib/finance/money";
import { prisma } from "@/lib/prisma";
import { createAccount, createTransaction, logout } from "./actions";

type SearchParams = Promise<{ created?: string; error?: string }>;

async function DashboardContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const params = await searchParams;
  const userId = session.user.id;
  const nowParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = Number(nowParts.find((part) => part.type === "year")?.value);
  const month = Number(nowParts.find((part) => part.type === "month")?.value);
  const startOfMonth = new Date(Date.UTC(year, month - 1, 1, 3));
  const startOfNextMonth = new Date(Date.UTC(year, month, 1, 3));

  const [accounts, accountTotals, incomingTransfers, monthlyTotals, transactions] =
    await Promise.all([
      prisma.account.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, type: true, initialCents: true, color: true, isArchived: true },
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
      prisma.transaction.groupBy({
        by: ["type"],
        where: {
          userId,
          status: "CONFIRMED",
          transactionDate: { gte: startOfMonth, lt: startOfNextMonth },
          type: { in: ["INCOME", "EXPENSE"] },
        },
        _sum: { amountCents: true },
      }),
      prisma.transaction.findMany({
        where: { userId, status: { not: "CANCELLED" } },
        orderBy: { transactionDate: "desc" },
        take: 8,
        select: {
          id: true,
          description: true,
          amountCents: true,
          type: true,
          status: true,
          transactionDate: true,
          account: { select: { name: true } },
        },
      }),
    ]);

  const balances = new Map(accounts.map((account) => [account.id, account.initialCents]));
  for (const total of accountTotals) {
    const amount = total._sum.amountCents ?? BigInt(0);
    const current = balances.get(total.accountId) ?? BigInt(0);
    balances.set(
      total.accountId,
      total.type === "INCOME" ? current + amount : current - amount,
    );
  }
  for (const total of incomingTransfers) {
    if (!total.destinationId) continue;
    const current = balances.get(total.destinationId) ?? BigInt(0);
    balances.set(total.destinationId, current + (total._sum.amountCents ?? BigInt(0)));
  }

  const totalBalance = [...balances.values()].reduce((sum, balance) => sum + balance, BigInt(0));
  const income = monthlyTotals.find((total) => total.type === "INCOME")?._sum.amountCents ?? BigInt(0);
  const expenses = monthlyTotals.find((total) => total.type === "EXPENSE")?._sum.amountCents ?? BigInt(0);
  const monthLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  }).format(startOfMonth);
  const activeAccounts = accounts.filter((account) => !account.isArchived);

  if (accounts.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center px-5 py-10">
        <section className="w-full max-w-xl rounded-3xl border border-white/[0.09] bg-surface p-6 shadow-2xl sm:p-9">
          <div className="flex min-w-0 items-center gap-4">
            <Image src="/mascote-capuz.png" alt="Mascote TK" width={84} height={84} className="size-14 shrink-0 rounded-2xl object-cover sm:size-16" />
            <div>
              <p className="text-sm text-accent">Vamos começar</p>
              <h1 className="mt-1 text-xl font-semibold sm:text-2xl">Adicione sua primeira conta</h1>
            </div>
          </div>
          <p className="mt-5 text-sm leading-6 text-foreground/60">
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
            <button type="submit" className="mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-[#090b1d] sm:col-span-2">
              <CirclePlus size={18} />
              Criar conta
            </button>
          </form>
          <form action={logout} className="mt-5 text-center">
            <button className="text-sm text-foreground/45 hover:text-foreground/75">Sair da conta</button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden border-r border-white/[0.07] bg-black/[0.08] px-5 py-7 lg:flex lg:flex-col">
        <Link href="/" className="mb-10 flex items-center gap-3 px-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary"><Wallet size={20} /></span>
          <span className="font-semibold">TK<span className="text-primary">Finance</span></span>
        </Link>
        <nav className="space-y-1">
          <a href="#overview" className={navActive}><LayoutDashboard size={18} /> Visão geral</a>
          <a href="#transactions" className={navLink}><ArrowLeftRight size={18} /> Lançamentos</a>
          <a href="#accounts" className={navLink}><Wallet size={18} /> Contas</a>
        </nav>
        <div className="mt-auto rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
          <Image src="/mascote-capuz.png" alt="" width={54} height={54} className="mb-3 size-11 rounded-xl object-cover" />
          <p className="text-sm font-medium">Seu ritmo, suas escolhas.</p>
          <p className="mt-1 text-xs leading-5 text-foreground/45">Um registro de cada vez já faz diferença.</p>
        </div>
        <form action={logout} className="mt-5">
          <button className={`${navLink} w-full`}><LogOut size={18} /> Sair</button>
        </form>
      </aside>

      <main id="overview" className="mx-auto w-full min-w-0 max-w-[1440px] px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 sm:px-8 sm:py-8 lg:px-10 lg:py-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm capitalize text-accent">{monthLabel}</p>
            <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
              Olá, {session.user.name?.split(" ")[0] ?? "por aqui"}
            </h1>
          </div>
          <form action={logout} className="lg:hidden">
            <button className="rounded-xl border border-white/10 p-2.5 text-foreground/70" aria-label="Sair"><LogOut size={18} /></button>
          </form>
        </header>

        <FormMessage error={params.error} created={params.created} />

        <section className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4 sm:gap-4">
          <SummaryCard label="Saldo total" value={formatCents(totalBalance)} icon={<Wallet size={18} />} accent />
          <SummaryCard label="Receitas no mês" value={formatCents(income)} icon={<ArrowDownLeft size={18} />} positive />
          <SummaryCard label="Despesas no mês" value={formatCents(expenses)} icon={<ArrowUpRight size={18} />} />
          <SummaryCard label="Contas ativas" value={String(activeAccounts.length)} icon={<WalletCards size={18} />} />
        </section>

        <div className="mt-5 grid min-w-0 items-start gap-5 xl:grid-cols-[1.25fr_0.75fr] sm:mt-6 sm:gap-6">
          <section id="transactions" className="min-w-0 rounded-2xl border border-white/[0.08] bg-surface p-4 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold">Movimentações recentes</h2>
                <p className="mt-1 text-sm text-foreground/45">Últimos lançamentos das suas contas</p>
              </div>
              <span className="rounded-lg bg-white/[0.05] p-2 text-accent"><ArrowLeftRight size={17} /></span>
            </div>
            {transactions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
                <p className="text-sm text-foreground/65">Ainda não há movimentações.</p>
                <p className="mt-1 text-xs text-foreground/40">Registre sua primeira receita ou despesa ao lado.</p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center gap-3 py-3.5">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${transaction.type === "INCOME" ? "bg-positive/10 text-positive" : "bg-danger/10 text-danger"}`}>
                      {transaction.type === "INCOME" ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{transaction.description}</p>
                      <p className="mt-1 text-xs text-foreground/45">
                        {transaction.account.name} · {new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "America/Sao_Paulo" }).format(transaction.transactionDate)}
                        {transaction.status === "PENDING" ? " · Pendente" : ""}
                      </p>
                    </div>
                    <p className={`max-w-[42%] break-words text-right text-xs font-semibold sm:text-sm ${transaction.type === "INCOME" ? "text-positive" : ""}`}>
                      {transaction.type === "EXPENSE" ? "− " : "+ "}{formatCents(transaction.amountCents)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="min-w-0 rounded-2xl border border-white/[0.08] bg-surface p-4 sm:p-6">
            <div className="mb-5">
              <h2 className="font-semibold">Novo lançamento</h2>
              <p className="mt-1 text-sm text-foreground/45">Registre uma receita ou despesa.</p>
            </div>
            <form action={createTransaction} className="space-y-4">
              <label className="block space-y-2 text-sm">
                Descrição
                <input name="description" required minLength={2} maxLength={120} placeholder="Ex.: Mercado" className={inputClass} />
              </label>
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                <label className="block space-y-2 text-sm">
                  Tipo
                  <select name="type" className={inputClass} defaultValue="EXPENSE">
                    <option value="EXPENSE">Despesa</option>
                    <option value="INCOME">Receita</option>
                  </select>
                </label>
                <label className="block space-y-2 text-sm">
                  Valor
                  <input name="amount" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" placeholder="0,00" className={inputClass} />
                </label>
              </div>
              <label className="block space-y-2 text-sm">
                Conta
                <select name="accountId" required className={inputClass}>
                  {activeAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
                </select>
              </label>
              <label className="block space-y-2 text-sm">
                Data
                <input name="date" type="date" required defaultValue={new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })} className={inputClass} />
              </label>
              <button type="submit" className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-[#090b1d] transition-transform hover:-translate-y-0.5">
                <Plus size={17} />
                Salvar lançamento
              </button>
            </form>
          </section>
        </div>

        <section id="accounts" className="mt-5 min-w-0 rounded-2xl border border-white/[0.08] bg-surface p-4 sm:mt-6 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Suas contas</h2>
              <p className="mt-1 text-sm text-foreground/45">Saldos calculados pelas movimentações confirmadas.</p>
            </div>
          </div>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {accounts.map((account) => (
              <div key={account.id} className={`flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] p-4 ${account.isArchived ? "opacity-55" : ""}`}>
                <div className="flex items-center gap-3">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: account.color }} />
                  <div>
                    <p className="text-sm font-medium">{account.name}</p>
                    <p className="mt-1 text-xs text-foreground/40">{account.isArchived ? "Arquivada" : accountTypeLabel(account.type)}</p>
                  </div>
                </div>
                <p className="text-sm font-semibold">{formatCents(balances.get(account.id) ?? account.initialCents)}</p>
              </div>
            ))}
          </div>
          <details className="mt-4 rounded-xl border border-dashed border-white/10">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-accent hover:bg-white/[0.025]">
              <CirclePlus size={17} />
              Adicionar outra conta
            </summary>
            <form action={createAccount} className="grid gap-3 border-t border-white/[0.07] p-4 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-end">
              <label className="space-y-2 text-sm">
                Nome da conta
                <input name="name" required minLength={2} maxLength={60} placeholder="Ex.: Poupança" className={inputClass} />
              </label>
              <label className="space-y-2 text-sm">
                Tipo
                <AccountTypeSelect />
              </label>
              <label className="space-y-2 text-sm">
                Saldo inicial
                <input name="initialBalance" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" placeholder="0,00" defaultValue="0,00" className={inputClass} />
              </label>
              <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-[#090b1d]">
                <Plus size={17} />
                Adicionar
              </button>
            </form>
          </details>
        </section>
      </main>
      <nav aria-label="Navegação do painel" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#0b0d20]/95 px-2 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-3 gap-1">
          <a href="#overview" className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-primary">
            <LayoutDashboard size={18} />
            <span className="text-[10px] font-medium">Visão geral</span>
          </a>
          <a href="#transactions" className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-foreground/60 hover:bg-white/5">
            <ArrowLeftRight size={18} />
            <span className="text-[10px] font-medium">Lançamentos</span>
          </a>
          <a href="#accounts" className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-foreground/60 hover:bg-white/5">
            <Wallet size={18} />
            <span className="text-[10px] font-medium">Contas</span>
          </a>
        </div>
      </nav>
    </div>
  );
}

export default function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-7xl px-6 py-10 text-foreground/55">Carregando seu painel...</main>}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  accent = false,
  positive = false,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent?: boolean;
  positive?: boolean;
}) {
  return (
    <article className={`rounded-2xl border p-5 ${accent ? "border-primary/20 bg-primary/[0.08]" : "border-white/[0.08] bg-surface"}`}>
      <div className="flex items-center justify-between">
        <p className="text-sm text-foreground/55">{label}</p>
        <span className={`rounded-lg p-2 ${positive ? "bg-positive/10 text-positive" : "bg-white/[0.05] text-accent"}`}>{icon}</span>
      </div>
      <p className="mt-5 break-words text-xl font-semibold tracking-tight sm:text-2xl">{value}</p>
    </article>
  );
}

function FormMessage({ error, created }: { error?: string; created?: string }) {
  if (error === "invalid-account") {
    return <p role="alert" className="mt-4 rounded-lg border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">Confira os dados da conta e o valor informado.</p>;
  }
  if (error === "invalid-transaction") {
    return <p role="alert" className="mt-4 rounded-lg border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">Confira os dados do lançamento. Informe um valor positivo com até duas casas decimais.</p>;
  }
  if (created === "account") {
    return <p role="status" className="mt-4 rounded-lg border border-positive/20 bg-positive/10 px-3 py-2 text-sm text-positive">Conta criada. Agora você já pode registrar movimentações.</p>;
  }
  if (created === "transaction") {
    return <p role="status" className="mt-4 rounded-lg border border-positive/20 bg-positive/10 px-3 py-2 text-sm text-positive">Lançamento salvo.</p>;
  }
  return null;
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

function accountTypeLabel(type: string) {
  const labels: Record<string, string> = {
    CHECKING: "Conta corrente",
    SAVINGS: "Poupança",
    WALLET: "Carteira",
    CASH: "Dinheiro",
    DIGITAL: "Conta digital",
    INVESTMENT: "Investimentos",
    OTHER: "Outra conta",
  };
  return labels[type] ?? "Conta";
}

const inputClass = "h-11 w-full rounded-xl border border-white/10 bg-[#0f1128] px-3 text-sm text-foreground outline-none transition-colors focus:border-primary/70";
const navActive = "flex items-center gap-3 rounded-xl bg-primary/10 px-3 py-2.5 text-sm font-medium text-primary";
const navLink = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground/55 transition-colors hover:bg-white/[0.05] hover:text-foreground";
