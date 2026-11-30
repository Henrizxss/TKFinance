import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";

async function DashboardContent() {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
      <div className="mb-8">
        <p className="text-sm text-accent">Painel financeiro</p>
        <h1 className="mt-2 text-3xl font-semibold">Olá, {session.user?.name ?? "TK"}</h1>
      </div>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {["Saldo total", "Receitas", "Despesas", "Patrimônio"].map((label) => (
          <article key={label} className="rounded-2xl border border-white/8 bg-white/[0.04] p-5">
            <p className="text-sm text-foreground/60">{label}</p>
            <p className="mt-4 text-2xl font-semibold">R$ 0,00</p>
          </article>
        ))}
      </section>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<main className="mx-auto min-h-screen max-w-7xl px-6 py-10">Carregando painel...</main>}>
      <DashboardContent />
    </Suspense>
  );
}
