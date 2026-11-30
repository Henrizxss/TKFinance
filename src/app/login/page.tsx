import Image from "next/image";
import Link from "next/link";
import { login } from "./actions";

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh w-full lg:grid-cols-[minmax(320px,420px)_1fr]">
      <section className="flex min-w-0 items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
        <form action={login} className="w-full max-w-sm space-y-5">
          <div>
            <p className="mb-2 text-sm font-semibold text-primary">TKFinance</p>
            <h1 className="text-2xl font-semibold sm:text-3xl">Bem-vindo de volta</h1>
            <p className="mt-2 text-sm text-foreground/60">Acesse seu controle financeiro.</p>
          </div>
          <label className="block space-y-2 text-sm">
            E-mail
            <input name="email" type="email" autoComplete="email" required className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-base outline-none focus:border-primary sm:text-sm" />
          </label>
          <label className="block space-y-2 text-sm">
            Senha
            <input name="password" type="password" autoComplete="current-password" required minLength={8} className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-base outline-none focus:border-primary sm:text-sm" />
          </label>
          <button type="submit" className="h-12 w-full rounded-xl bg-primary font-semibold text-[#090b1d] transition-transform active:scale-[0.99]">Entrar</button>
          <p className="text-center text-sm text-foreground/60">
            Ainda não possui conta? <Link href="/signup" className="text-accent">Criar conta</Link>
          </p>
        </form>
      </section>
      <section className="relative hidden min-w-0 items-center justify-center overflow-hidden border-l border-white/8 bg-white/[0.02] lg:flex">
        <div className="absolute size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative rounded-[2rem] border border-white/[0.08] bg-white/[0.035] p-5 text-center">
          <Image src="/mascote-capuz.png" alt="Mascote TK" width={300} height={300} priority className="h-auto w-64 xl:w-72" />
          <p className="mt-3 text-sm text-accent">Bom ter você de volta.</p>
        </div>
      </section>
    </main>
  );
}
