import Image from "next/image";
import { Palette, ShieldCheck, UserRound } from "lucide-react";
import { auth } from "@/auth";
import { ThemeToggle } from "@/components/finance/theme-toggle";
import { FinancePageBoundary } from "@/components/finance/page-boundary";

export default function SettingsPage() {
  return (
    <FinancePageBoundary>
      <SettingsContent />
    </FinancePageBoundary>
  );
}

async function SettingsContent() {
  const session = await auth();
  const user = session!.user!;
  const initials = (user.name ?? "TK").trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <main className="mx-auto w-full max-w-[1100px] px-4 pb-10 pt-6 sm:px-7 sm:pt-8 xl:px-10">
      <header className="mb-6">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">Sua conta</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Configurações</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Personalize sua experiência no TKFinance.</p>
      </header>
      <div className="space-y-4">
        <section className="surface-card p-4 sm:p-6">
          <header className="mb-5 flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><UserRound size={18} /></span>
            <div><h2 className="text-sm font-semibold">Perfil</h2><p className="mt-1 text-xs text-[var(--muted)]">Informações da sua sessão.</p></div>
          </header>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border)] bg-background p-4">
            <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {user.image ? <Image src={user.image} alt="" width={48} height={48} className="size-full object-cover" /> : initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name ?? "Usuário TKFinance"}</p>
              <p className="mt-1 truncate text-xs text-[var(--muted)]">{user.email}</p>
            </div>
          </div>
        </section>

        <section className="surface-card p-4 sm:p-6">
          <header className="mb-5 flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Palette size={18} /></span>
            <div><h2 className="text-sm font-semibold">Aparência</h2><p className="mt-1 text-xs text-[var(--muted)]">Escolha um tema confortável para você.</p></div>
          </header>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-background p-4">
            <div>
              <p className="text-sm font-medium">Tema claro ou escuro</p>
              <p className="mt-1 text-xs text-[var(--muted)]">Sua escolha fica salva neste navegador.</p>
            </div>
            <ThemeToggle />
          </div>
        </section>

        <section className="surface-card p-4 sm:p-6">
          <header className="mb-4 flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-positive/10 text-positive"><ShieldCheck size={18} /></span>
            <div><h2 className="text-sm font-semibold">Privacidade e segurança</h2><p className="mt-1 text-xs text-[var(--muted)]">Seu espaço financeiro é isolado por usuário.</p></div>
          </header>
          <p className="max-w-2xl text-xs leading-5 text-[var(--muted)]">
            O TKFinance não conecta à sua instituição financeira. As contas e movimentações exibidas são as que você cadastrar manualmente.
          </p>
        </section>
      </div>
    </main>
  );
}
