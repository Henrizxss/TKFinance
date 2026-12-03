import { ArrowDownLeft, ArrowUpRight, Plus, Tags } from "lucide-react";
import { auth } from "@/auth";
import { ConfirmDeleteButton } from "@/components/finance/confirm-delete-button";
import { FinancePageBoundary } from "@/components/finance/page-boundary";
import { SubmitButton } from "@/components/finance/submit-button";
import { prisma } from "@/lib/prisma";
import { createCategory, deleteCategory, updateCategory } from "../dashboard/actions";

type Params = Promise<{ created?: string; updated?: string; deleted?: string; error?: string }>;

export default function CategoriesPage({ searchParams }: { searchParams: Params }) {
  return (
    <FinancePageBoundary>
      <CategoriesContent searchParams={searchParams} />
    </FinancePageBoundary>
  );
}

async function CategoriesContent({ searchParams }: { searchParams: Params }) {
  const session = await auth();
  const params = await searchParams;
  const categories = await prisma.category.findMany({
    where: { userId: session!.user!.id! },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      color: true,
      type: true,
      _count: { select: { transactions: true, budgetCategories: true } },
    },
  });
  const income = categories.filter((category) => category.type === "INCOME");
  const expenses = categories.filter((category) => category.type === "EXPENSE");

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pb-10 pt-6 sm:px-7 sm:pt-8 xl:px-10">
      <header className="mb-6">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">Organização</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Categorias</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Agrupe receitas e despesas para entender seus hábitos.</p>
      </header>
      {params.error === "duplicate" && <Notice tone="danger">Já existe uma categoria com esse nome e tipo.</Notice>}
      {params.error === "invalid" && <Notice tone="danger">Confira o nome, tipo e cor da categoria.</Notice>}
      {params.error === "category-in-use" && <Notice tone="danger">Esta categoria está vinculada a transações ou orçamentos. Ela não pode ser excluída nem mudar de tipo até que esses vínculos sejam removidos.</Notice>}
      {params.error === "missing-category" && <Notice tone="danger">A categoria não existe mais ou não pode ser alterada.</Notice>}
      {params.created === "category" && <Notice tone="positive">Categoria criada.</Notice>}
      {params.updated === "category" && <Notice tone="positive">Categoria atualizada.</Notice>}
      {params.deleted === "category" && <Notice tone="positive">Categoria excluída.</Notice>}

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
        <div className="grid gap-4 md:grid-cols-2">
          <CategoryGroup title="Despesas" icon={<ArrowUpRight size={17} />} items={expenses} />
          <CategoryGroup title="Receitas" icon={<ArrowDownLeft size={17} />} items={income} />
        </div>
        <section className="surface-card h-fit p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Tags size={18} /></span>
            <div>
              <h2 className="text-sm font-semibold">Nova categoria</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">Crie um grupo personalizado.</p>
            </div>
          </div>
          <form action={createCategory} className="space-y-4">
            <label className="block space-y-2 text-xs">
              Nome
              <input name="name" required minLength={2} maxLength={50} placeholder="Ex.: Moradia" className={inputClass} />
            </label>
            <label className="block space-y-2 text-xs">
              Tipo
              <select name="type" className={inputClass} defaultValue="EXPENSE">
                <option value="EXPENSE">Despesa</option>
                <option value="INCOME">Receita</option>
              </select>
            </label>
            <label className="block space-y-2 text-xs">
              Cor
              <input name="color" type="color" defaultValue="#7c8cff" className="h-11 w-full cursor-pointer rounded-lg border border-[var(--border)] bg-background p-1.5" />
            </label>
            <SubmitButton pendingText="Criando categoria..." className="finance-primary-action inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold">
              <Plus size={16} /> Criar categoria
            </SubmitButton>
          </form>
        </section>
      </section>
    </main>
  );
}

function CategoryGroup({ title, icon, items }: { title: string; icon: React.ReactNode; items: { id: string; name: string; color: string; type: string; _count: { transactions: number; budgetCategories: number } }[] }) {
  return (
    <section className="surface-card min-w-0 p-4 sm:p-5">
      <header className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold">{icon}{title}</h2>
        <span className="rounded-full bg-[var(--surface-strong)] px-2 py-1 text-[10px] text-[var(--muted)]">{items.length}</span>
      </header>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] px-3 py-7 text-center text-xs text-[var(--muted)]">Nenhuma categoria cadastrada.</p>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {items.map((category) => (
            <li key={category.id} className="min-w-0 space-y-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
                <span className="min-w-0 flex-1 truncate text-sm">{category.name}</span>
                <span className="shrink-0 text-[10px] text-[var(--muted)]">{category._count.transactions} lanç.</span>
              </div>
              <div className="flex flex-col gap-2 pl-5 sm:flex-row sm:items-start">
                <details className="min-w-0 flex-1">
                  <summary className="cursor-pointer text-xs font-medium text-primary">Editar categoria</summary>
                  <form action={updateCategory} className="mt-3 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                    <input type="hidden" name="categoryId" value={category.id} />
                    <label className="block space-y-2 text-xs">
                      Nome
                      <input name="name" required minLength={2} maxLength={50} defaultValue={category.name} className={inputClass} />
                    </label>
                    <label className="block space-y-2 text-xs">
                      Tipo
                      <select name="type" defaultValue={category.type} className={inputClass}>
                        <option value="EXPENSE">Despesa</option>
                        <option value="INCOME">Receita</option>
                      </select>
                    </label>
                    <label className="block space-y-2 text-xs">
                      Cor
                      <input name="color" type="color" defaultValue={category.color} className="h-10 w-full cursor-pointer rounded-lg border border-[var(--border)] bg-background p-1.5" />
                    </label>
                    <SubmitButton pendingText="Salvando..." className="h-9 w-full rounded-lg bg-primary px-3 text-xs font-semibold text-white">Salvar alterações</SubmitButton>
                  </form>
                </details>
                <form action={deleteCategory} className="shrink-0">
                  <input type="hidden" name="categoryId" value={category.id} />
                  <ConfirmDeleteButton
                    message={`Excluir a categoria "${category.name}"?`}
                    className="h-9 w-full rounded-lg border border-danger/25 px-3 text-xs font-medium text-danger hover:bg-danger/10 sm:w-auto"
                  >
                    Excluir
                  </ConfirmDeleteButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Notice({ children, tone }: { children: string; tone: "danger" | "positive" }) {
  return <p role={tone === "danger" ? "alert" : "status"} className={`mb-4 rounded-lg border px-3 py-2 text-sm ${tone === "danger" ? "border-danger/20 bg-danger/10 text-danger" : "border-positive/20 bg-positive/10 text-positive"}`}>{children}</p>;
}

const inputClass = "h-11 w-full rounded-lg border border-[var(--border)] bg-background px-3 text-sm text-foreground outline-none focus:border-primary/70";
