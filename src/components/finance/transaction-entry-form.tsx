"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { createTransaction, updateTransaction } from "@/app/(finance)/dashboard/actions";
import { SubmitButton } from "./submit-button";

type CategoryOption = { id: string; name: string; type: string };
type AccountOption = { id: string; name: string };
type TransactionKind = "INCOME" | "EXPENSE";
type EditableTransaction = {
  id: string;
  description: string;
  amountCents: bigint;
  type: string;
  transactionDate: Date;
  accountId: string;
  categoryId: string | null;
};

export function TransactionEntryForm({
  accounts,
  categories,
}: {
  accounts: AccountOption[];
  categories: CategoryOption[];
}) {
  const [type, setType] = useState<TransactionKind>("EXPENSE");
  const availableCategories = categories.filter((category) => category.type === type);

  return (
    <form action={createTransaction} className="grid gap-4 border-t border-[var(--border)] p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-6">
      <label className="space-y-2 text-xs sm:col-span-2 xl:col-span-2">
        Descrição
        <input name="description" required minLength={2} maxLength={120} placeholder="Ex.: Mercado" className={inputClass} />
      </label>
      <label className="space-y-2 text-xs">
        Tipo
        <select
          name="type"
          value={type}
          onChange={(event) => setType(event.target.value as TransactionKind)}
          className={inputClass}
        >
          <option value="EXPENSE">Despesa</option>
          <option value="INCOME">Receita</option>
        </select>
      </label>
      <label className="space-y-2 text-xs">
        Valor
        <input name="amount" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" placeholder="0,00" className={inputClass} />
      </label>
      <label className="space-y-2 text-xs">
        Conta
        <select name="accountId" required className={inputClass}>
          {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
        </select>
      </label>
      <label className="space-y-2 text-xs">
        Data
        <input name="date" type="date" required defaultValue={new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })} className={inputClass} />
      </label>
      <label className="space-y-2 text-xs sm:col-span-2 xl:col-span-2">
        Categoria (opcional)
        <select key={type} name="categoryId" defaultValue="" className={inputClass}>
          <option value="">Sem categoria</option>
          {availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>
      <SubmitButton pendingText="Salvando transação..." className="finance-primary-action inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold sm:col-span-2 xl:col-span-4">
        <Plus size={16} /> Salvar transação
      </SubmitButton>
    </form>
  );
}

export function TransactionEditForm({
  transaction,
  accounts,
  categories,
}: {
  transaction: EditableTransaction;
  accounts: AccountOption[];
  categories: CategoryOption[];
}) {
  const [type, setType] = useState<TransactionKind>(transaction.type === "INCOME" ? "INCOME" : "EXPENSE");
  const availableCategories = categories.filter((category) => category.type === type);

  return (
    <details className="w-full">
      <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-lg border border-[var(--border)] px-3 text-xs font-medium hover:bg-[var(--surface-strong)]">
        <Pencil size={14} /> Editar transação
      </summary>
      <form action={updateTransaction} className="mt-3 grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:grid-cols-2 lg:grid-cols-3">
        <input type="hidden" name="transactionId" value={transaction.id} />
        <label className="space-y-2 text-xs">
          Descrição
          <input name="description" required minLength={2} maxLength={120} defaultValue={transaction.description} className={inputClass} />
        </label>
        <label className="space-y-2 text-xs">
          Tipo
          <select
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value as TransactionKind)}
            className={inputClass}
          >
            <option value="EXPENSE">Despesa</option>
            <option value="INCOME">Receita</option>
          </select>
        </label>
        <label className="space-y-2 text-xs">
          Valor
          <input name="amount" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue={amountInput(transaction.amountCents)} className={inputClass} />
        </label>
        <label className="space-y-2 text-xs">
          Conta
          <select name="accountId" required defaultValue={transaction.accountId} className={inputClass}>
            {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
          </select>
        </label>
        <label className="space-y-2 text-xs">
          Data
          <input name="date" type="date" required defaultValue={transaction.transactionDate.toISOString().slice(0, 10)} className={inputClass} />
        </label>
        <label className="space-y-2 text-xs">
          Categoria
          <select key={type} name="categoryId" defaultValue={transaction.categoryId ?? ""} className={inputClass}>
            <option value="">Sem categoria</option>
            {availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <SubmitButton pendingText="Salvando alterações..." className="finance-primary-action inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold sm:col-span-2 lg:col-span-3">
          Salvar alterações
        </SubmitButton>
      </form>
    </details>
  );
}

function amountInput(cents: bigint) {
  return `${cents / BigInt(100)}.${(cents % BigInt(100)).toString().padStart(2, "0")}`;
}

const inputClass = "h-10 w-full rounded-lg border border-[var(--border)] bg-background px-3 text-sm text-foreground outline-none focus:border-primary/70";
