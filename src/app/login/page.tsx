import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { SubmitButton } from "@/components/finance/submit-button";
import { login } from "./actions";

async function LoginContent({ searchParams }: { searchParams: Promise<{ error?: string; created?: string }> }) {
  const params = await searchParams;
  return (
    <main className="grid min-h-dvh w-full lg:grid-cols-[minmax(320px,420px)_1fr]">
      <section className="flex min-w-0 items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
        <form action={login} className="w-full max-w-sm space-y-5">
          <div>
            <p className="mb-2 text-sm font-semibold text-primary">TKFinance</p>
            <h1 className="text-2xl font-semibold sm:text-3xl">Bem-vindo de volta</h1>
            <p className="mt-2 text-sm text-foreground/60">Acesse seu controle financeiro.</p>
          </div>
          {params.error === "invalid" && <p role="alert" className="rounded-lg border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">E-mail ou senha inválidos.</p>}
          {params.error === "method" && <p role="alert" className="rounded-lg border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">Use o formulário de login para entrar na sua conta.</p>}
          {params.created === "1" && <p role="status" className="rounded-lg border border-positive/20 bg-positive/10 px-3 py-2 text-sm text-positive">Conta criada. Agora você já pode entrar.</p>}
          <label className="block space-y-2 text-sm">
            E-mail
            <input name="email" type="email" autoComplete="email" required className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-base outline-none focus:border-primary sm:text-sm" />
          </label>
          <label className="block space-y-2 text-sm">
            Senha
            <input name="password" type="password" autoComplete="current-password" required minLength={8} className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-base outline-none focus:border-primary sm:text-sm" />
          </label>
          <SubmitButton pendingText="Entrando..." className="finance-primary-action inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl font-semibold">Entrar</SubmitButton>
          <p className="text-center text-sm text-foreground/60">
            Ainda não possui conta? <Link href="/signup" className="text-accent">Criar conta</Link>
          </p>
        </form>
      </section>
      <section className="relative hidden min-w-0 items-center justify-center overflow-hidden border-l border-[var(--border)] bg-[var(--surface-strong)] lg:flex">
        <div className="absolute size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] p-5 text-center">
          <Image src="/mascote-capuz.png" alt="Mascote TK" width={300} height={300} priority className="h-auto w-64 xl:w-72" />
          <p className="mt-3 text-sm text-accent">Bom ter você de volta.</p>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; created?: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-background" aria-label="Carregando login" />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
