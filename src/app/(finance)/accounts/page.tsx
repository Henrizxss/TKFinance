import { CreditCard, Plus, Wallet } from "lucide-react";
import { auth } from "@/auth";
import { ConfirmDeleteButton } from "@/components/finance/confirm-delete-button";
import { FinancePageBoundary } from "@/components/finance/page-boundary";
import { SubmitButton } from "@/components/finance/submit-button";
import { formatCents } from "@/lib/finance/money";
import { prisma } from "@/lib/prisma";
import {
  createAccount,
  createCreditCard,
  deleteAccount,
  deleteCreditCard,
  toggleAccountArchive,
  updateAccount,
  updateCreditCard,
} from "../dashboard/actions";

type Params = Promise<{ created?: string; updated?: string; deleted?: string; error?: string }>;

export default function AccountsPage({ searchParams }: { searchParams: Params }) {
  return (
    <FinancePageBoundary>
      <AccountsContent searchParams={searchParams} />
    </FinancePageBoundary>
  );
}

async function AccountsContent({ searchParams }: { searchParams: Params }) {
  const session = await auth();
  const params = await searchParams;
  const userId = session!.user!.id!;
  const [accounts, transactions, incomingTransfers, cards] = await Promise.all([
    prisma.account.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        type: true,
        initialCents: true,
        color: true,
        isArchived: true,
        _count: { select: { transactions: true, transfersIn: true } },
      },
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
    prisma.creditCard.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        issuer: true,
        brand: true,
        limitCents: true,
        closingDay: true,
        dueDay: true,
        color: true,
        _count: { select: { purchases: true, invoices: true } },
      },
    }),
  ]);
  const balances = new Map(accounts.map((account) => [account.id, account.initialCents]));
  for (const transaction of transactions) {
    const current = balances.get(transaction.accountId) ?? BigInt(0);
    const amount = transaction._sum.amountCents ?? BigInt(0);
    balances.set(transaction.accountId, transaction.type === "INCOME" ? current + amount : current - amount);
  }
  for (const transfer of incomingTransfers) {
    if (!transfer.destinationId) continue;
    const current = balances.get(transfer.destinationId) ?? BigInt(0);
    balances.set(transfer.destinationId, current + (transfer._sum.amountCents ?? BigInt(0)));
  }
  const totalBalance = [...balances.values()].reduce((sum, amount) => sum + amount, BigInt(0));
  const activeCount = accounts.filter((account) => !account.isArchived).length;

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pb-10 pt-6 sm:px-7 sm:pt-8 xl:px-10">
      <header className="mb-6">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">Contas e cartões</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Onde está seu dinheiro</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Acompanhe contas, carteiras e os limites dos seus cartões.</p>
      </header>

      {params.error === "invalid-account" && <Notice tone="danger">Confira os dados da conta e o saldo inicial.</Notice>}
      {params.error === "invalid-card" && <Notice tone="danger">Confira os dados do cartão, o limite e os dias de fechamento e vencimento.</Notice>}
      {params.error === "account-in-use" && <Notice tone="danger">A conta possui movimentações vinculadas e não pode ser excluída. Você pode arquivá-la para mantê-la no histórico.</Notice>}
      {params.error === "card-in-use" && <Notice tone="danger">O cartão possui compras ou faturas vinculadas e não pode ser excluído.</Notice>}
      {params.error === "missing-account" && <Notice tone="danger">A conta não existe mais ou não pode ser alterada.</Notice>}
      {params.error === "missing-card" && <Notice tone="danger">O cartão não existe mais ou não pode ser alterado.</Notice>}
      {params.created === "account" && <Notice tone="positive">Conta criada.</Notice>}
      {params.created === "card" && <Notice tone="positive">Cartão cadastrado.</Notice>}
      {params.updated === "account" && <Notice tone="positive">Conta atualizada.</Notice>}
      {params.updated === "account-archived" && <Notice tone="positive">Conta arquivada. As movimentações continuam no histórico.</Notice>}
      {params.updated === "account-restored" && <Notice tone="positive">Conta reativada.</Notice>}
      {params.updated === "card" && <Notice tone="positive">Cartão atualizado.</Notice>}
      {params.deleted === "account" && <Notice tone="positive">Conta excluída.</Notice>}
      {params.deleted === "card" && <Notice tone="positive">Cartão excluído.</Notice>}

      <section className="mb-5 grid gap-3 sm:grid-cols-2">
        <Metric label="Saldo total nas contas" value={formatCents(totalBalance)} icon={<Wallet size={17} />} />
        <Metric label="Contas ativas" value={String(activeCount)} icon={<CreditCard size={17} />} />
      </section>

      <section className="surface-card overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold">Contas e carteiras</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">Saldo inicial atualizado pelas movimentações confirmadas.</p>
          </div>
          <a href="#add-account" className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] px-3 text-xs font-medium hover:bg-[var(--surface-strong)]"><Plus size={15} /> Adicionar conta</a>
        </header>
        {accounts.length === 0 ? (
          <Empty text="Nenhuma conta cadastrada. Adicione uma conta para começar." />
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
            {accounts.map((account) => (
              <article key={account.id} className={`rounded-xl border border-[var(--border)] bg-background p-4 ${account.isArchived ? "opacity-55" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-strong)]"><i className="size-2.5 rounded-full" style={{ backgroundColor: account.color }} /></span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{account.name}</p>
                      <p className="mt-1 text-[11px] text-[var(--muted)]">{account.isArchived ? "Arquivada" : accountType(account.type)}</p>
                    </div>
                  </div>
                  <Wallet size={16} className="shrink-0 text-[var(--muted)]" />
                </div>
                <p className="mt-5 text-xl font-semibold tabular-nums">{formatCents(balances.get(account.id) ?? account.initialCents)}</p>
                <details className="mt-4 border-t border-[var(--border)] pt-3">
                  <summary className="cursor-pointer text-xs font-medium text-primary">Gerenciar conta</summary>
                  <form action={updateAccount} className="mt-3 space-y-3">
                    <input type="hidden" name="accountId" value={account.id} />
                    <label className="block space-y-2 text-xs">
                      Nome
                      <input name="name" required minLength={2} maxLength={60} defaultValue={account.name} className={inputClass} />
                    </label>
                    <label className="block space-y-2 text-xs">
                      Tipo de conta
                      <select name="type" defaultValue={account.type} className={inputClass}>
                        <option value="CHECKING">Conta corrente</option><option value="SAVINGS">Poupança</option><option value="WALLET">Carteira</option><option value="CASH">Dinheiro</option><option value="DIGITAL">Conta digital</option><option value="INVESTMENT">Investimentos</option><option value="OTHER">Outra</option>
                      </select>
                    </label>
                    <label className="block space-y-2 text-xs">
                      Saldo inicial
                      <input name="initialBalance" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue={centsInput(account.initialCents)} className={inputClass} />
                    </label>
                    <SubmitButton pendingText="Salvando..." className="h-9 w-full rounded-lg bg-primary px-3 text-xs font-semibold text-white">Salvar alterações</SubmitButton>
                  </form>
                  {account._count.transactions + account._count.transfersIn === 0 ? (
                    <form action={deleteAccount} className="mt-2">
                      <input type="hidden" name="accountId" value={account.id} />
                      <ConfirmDeleteButton
                        message={`Excluir a conta "${account.name}"?`}
                        className="h-9 w-full rounded-lg border border-danger/25 px-3 text-xs font-medium text-danger hover:bg-danger/10"
                      >
                        Excluir conta
                      </ConfirmDeleteButton>
                    </form>
                  ) : (
                    <form action={toggleAccountArchive} className="mt-2">
                      <input type="hidden" name="accountId" value={account.id} />
                      <SubmitButton pendingText={account.isArchived ? "Reativando..." : "Arquivando..."} className="h-9 w-full rounded-lg border border-[var(--border)] px-3 text-xs font-medium hover:bg-[var(--surface-strong)]">
                        {account.isArchived ? "Reativar conta" : "Arquivar conta"}
                      </SubmitButton>
                    </form>
                  )}
                </details>
              </article>
            ))}
          </div>
        )}
      </section>

      <details id="add-account" className="surface-card mt-4 overflow-hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-primary sm:px-5"><Plus size={16} /> Cadastrar conta</summary>
        <form action={createAccount} className="grid gap-4 border-t border-[var(--border)] p-4 sm:grid-cols-2 sm:p-5">
          <input type="hidden" name="returnTo" value="/accounts" />
          <label className="space-y-2 text-xs">
            Nome
            <input name="name" required minLength={2} maxLength={60} placeholder="Ex.: Conta principal" className={inputClass} />
          </label>
          <label className="space-y-2 text-xs">
            Tipo de conta
            <select name="type" className={inputClass} defaultValue="CHECKING">
              <option value="CHECKING">Conta corrente</option><option value="SAVINGS">Poupança</option><option value="WALLET">Carteira</option><option value="CASH">Dinheiro</option><option value="DIGITAL">Conta digital</option><option value="INVESTMENT">Investimentos</option><option value="OTHER">Outra</option>
            </select>
          </label>
          <label className="space-y-2 text-xs">
            Saldo inicial
            <input name="initialBalance" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue="0,00" className={inputClass} />
          </label>
          <SubmitButton pendingText="Salvando conta..." className="finance-primary-action inline-flex h-11 items-center justify-center gap-2 self-end rounded-xl px-4 text-sm font-semibold"><Plus size={16} /> Salvar conta</SubmitButton>
        </form>
      </details>

      <section className="surface-card mt-6 overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold">Cartões de crédito</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">Limites e datas de ciclo cadastrados.</p>
          </div>
          <a href="#add-card" className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] px-3 text-xs font-medium hover:bg-[var(--surface-strong)]"><Plus size={15} /> Adicionar cartão</a>
        </header>
        {cards.length === 0 ? (
          <Empty text="Nenhum cartão cadastrado." />
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
            {cards.map((card) => (
              <article key={card.id} className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-background p-4">
                <span className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: card.color }} />
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{card.name}</p>
                    <p className="mt-1 truncate text-xs text-[var(--muted)]">{card.issuer} · {card.brand}</p>
                  </div>
                  <CreditCard size={18} className="shrink-0" style={{ color: card.color }} />
                </div>
                <p className="mt-5 text-xs text-[var(--muted)]">Limite cadastrado</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{formatCents(card.limitCents)}</p>
                <div className="mt-4 flex justify-between border-t border-[var(--border)] pt-3 text-[10px] text-[var(--muted)]">
                  <span>Fecha dia {card.closingDay}</span><span>Vence dia {card.dueDay}</span>
                </div>
                <details className="mt-3 border-t border-[var(--border)] pt-3">
                  <summary className="cursor-pointer text-xs font-medium text-primary">Gerenciar cartão</summary>
                  <form action={updateCreditCard} className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="cardId" value={card.id} />
                    <label className="space-y-2 text-xs">Nome<input name="name" required minLength={2} maxLength={60} defaultValue={card.name} className={inputClass} /></label>
                    <label className="space-y-2 text-xs">Instituição<input name="issuer" required minLength={2} maxLength={60} defaultValue={card.issuer} className={inputClass} /></label>
                    <label className="space-y-2 text-xs">Bandeira<input name="brand" required minLength={2} maxLength={30} defaultValue={card.brand} className={inputClass} /></label>
                    <label className="space-y-2 text-xs">Limite<input name="limit" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue={centsInput(card.limitCents)} className={inputClass} /></label>
                    <label className="space-y-2 text-xs">Dia de fechamento<input name="closingDay" type="number" min="1" max="28" required defaultValue={card.closingDay} className={inputClass} /></label>
                    <label className="space-y-2 text-xs">Dia de vencimento<input name="dueDay" type="number" min="1" max="31" required defaultValue={card.dueDay} className={inputClass} /></label>
                    <label className="space-y-2 text-xs sm:col-span-2">Cor<input name="color" type="color" defaultValue={card.color} className="h-10 w-full rounded-lg border border-[var(--border)] bg-background p-1.5" /></label>
                    <SubmitButton pendingText="Salvando..." className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-white sm:col-span-2">Salvar alterações</SubmitButton>
                  </form>
                  {card._count.purchases + card._count.invoices === 0 ? (
                    <form action={deleteCreditCard} className="mt-2">
                      <input type="hidden" name="cardId" value={card.id} />
                      <ConfirmDeleteButton
                        message={`Excluir o cartão "${card.name}"?`}
                        className="h-9 w-full rounded-lg border border-danger/25 px-3 text-xs font-medium text-danger hover:bg-danger/10"
                      >
                        Excluir cartão
                      </ConfirmDeleteButton>
                    </form>
                  ) : (
                    <p className="mt-2 text-[11px] leading-5 text-[var(--muted)]">Este cartão tem compras ou faturas vinculadas e não pode ser excluído.</p>
                  )}
                </details>
              </article>
            ))}
          </div>
        )}
      </section>

      <details id="add-card" className="surface-card mt-4 overflow-hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-primary sm:px-5"><Plus size={16} /> Cadastrar cartão</summary>
        <form action={createCreditCard} className="grid gap-4 border-t border-[var(--border)] p-4 sm:grid-cols-2 lg:grid-cols-3 sm:p-5">
          <label className="space-y-2 text-xs">Nome do cartão<input name="name" required minLength={2} maxLength={60} placeholder="Ex.: Cartão principal" className={inputClass} /></label>
          <label className="space-y-2 text-xs">Instituição<input name="issuer" required minLength={2} maxLength={60} placeholder="Ex.: Banco" className={inputClass} /></label>
          <label className="space-y-2 text-xs">Bandeira<input name="brand" required minLength={2} maxLength={30} placeholder="Ex.: Visa" className={inputClass} /></label>
          <label className="space-y-2 text-xs">Limite total<input name="limit" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" placeholder="0,00" className={inputClass} /></label>
          <label className="space-y-2 text-xs">Dia de fechamento<input name="closingDay" type="number" min="1" max="28" required className={inputClass} /></label>
          <label className="space-y-2 text-xs">Dia de vencimento<input name="dueDay" type="number" min="1" max="31" required className={inputClass} /></label>
          <label className="space-y-2 text-xs">Cor identificadora<input name="color" type="color" defaultValue="#e17895" className="h-11 w-full rounded-lg border border-[var(--border)] bg-background p-1.5" /></label>
          <SubmitButton pendingText="Salvando cartão..." className="finance-primary-action inline-flex h-11 items-center justify-center gap-2 self-end rounded-xl px-4 text-sm font-semibold"><Plus size={16} /> Salvar cartão</SubmitButton>
        </form>
      </details>
    </main>
  );
}

function Metric({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return <article className="surface-card flex items-center justify-between p-4 sm:p-5"><div><p className="text-xs text-[var(--muted)]">{label}</p><p className="mt-2 text-xl font-semibold tabular-nums">{value}</p></div><span className="flex size-9 items-center justify-center rounded-xl bg-[var(--surface-strong)] text-[var(--muted)]">{icon}</span></article>;
}

function Empty({ text }: { text: string }) {
  return <p className="px-5 py-10 text-center text-sm text-[var(--muted)]">{text}</p>;
}

function Notice({ children, tone }: { children: string; tone: "danger" | "positive" }) {
  return <p role={tone === "danger" ? "alert" : "status"} className={`mb-4 rounded-lg border px-3 py-2 text-sm ${tone === "danger" ? "border-danger/20 bg-danger/10 text-danger" : "border-positive/20 bg-positive/10 text-positive"}`}>{children}</p>;
}

function accountType(type: string) {
  const labels: Record<string, string> = { CHECKING: "Conta corrente", SAVINGS: "Poupança", WALLET: "Carteira", CASH: "Dinheiro", DIGITAL: "Conta digital", INVESTMENT: "Investimentos", OTHER: "Outra conta" };
  return labels[type] ?? "Conta";
}

const inputClass = "h-11 w-full rounded-lg border border-[var(--border)] bg-background px-3 text-sm text-foreground outline-none focus:border-primary/70";

function centsInput(cents: bigint) {
  return `${cents / BigInt(100)}.${(cents % BigInt(100)).toString().padStart(2, "0")}`;
}
