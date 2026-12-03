import Image from "next/image";
import Link from "next/link";
import { SubmitButton } from "@/components/finance/submit-button";
import { signup } from "./actions";

export default function SignupPage() {
  return (
    <main className="grid min-h-dvh w-full lg:grid-cols-[1fr_minmax(320px,420px)]">
      <section className="relative hidden min-w-0 items-center justify-center overflow-hidden border-r border-[var(--border)] bg-[var(--surface-strong)] lg:flex">
        <div className="absolute size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] p-5 text-center">
          <Image src="/mascote-capuz.png" alt="Mascote TK" width={300} height={300} priority className="h-auto w-64 xl:w-72" />
          <p className="mt-3 text-sm text-accent">Novo ciclo. Novas possibilidades.</p>
        </div>
      </section>
      <section className="flex min-w-0 items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
        <form action={signup} className="w-full max-w-sm space-y-5">
          <div>
            <p className="mb-2 text-sm font-semibold text-primary">TKFinance</p>
            <h1 className="text-2xl font-semibold sm:text-3xl">Crie sua conta</h1>
            <p className="mt-2 text-sm text-foreground/60">Comece a organizar suas finanças.</p>
          </div>
          <label className="block space-y-2 text-sm">
            Nome
            <input name="name" autoComplete="name" required minLength={2} maxLength={80} className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-base outline-none focus:border-primary sm:text-sm" />
          </label>
          <label className="block space-y-2 text-sm">
            E-mail
            <input name="email" type="email" autoComplete="email" required className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-base outline-none focus:border-primary sm:text-sm" />
          </label>
          <label className="block space-y-2 text-sm">
            Senha
            <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-base outline-none focus:border-primary sm:text-sm" />
          </label>
          <SubmitButton pendingText="Criando sua conta..." className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-[#090b1d] transition-transform active:scale-[0.99]">Criar conta</SubmitButton>
          <p className="text-center text-sm text-foreground/60">
            Já possui conta? <Link href="/login" className="text-accent">Entrar</Link>
          </p>
        </form>
      </section>
    </main>
  );
}
