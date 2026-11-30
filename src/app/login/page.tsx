import Image from "next/image";
import Link from "next/link";
import { login } from "./actions";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[420px_1fr]">
      <section className="flex items-center justify-center px-6 py-12">
        <form action={login} className="w-full max-w-sm space-y-5">
          <div>
            <p className="mb-2 text-sm font-semibold text-primary">TKFinance</p>
            <h1 className="text-3xl font-semibold">Bem-vindo de volta</h1>
            <p className="mt-2 text-sm text-foreground/60">Acesse seu controle financeiro.</p>
          </div>
          <label className="block space-y-2 text-sm">
            E-mail
            <input name="email" type="email" required className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 outline-none focus:border-primary" />
          </label>
          <label className="block space-y-2 text-sm">
            Senha
            <input name="password" type="password" required minLength={8} className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 outline-none focus:border-primary" />
          </label>
          <button type="submit" className="h-12 w-full rounded-xl bg-primary font-semibold text-[#090b1d]">Entrar</button>
          <p className="text-center text-sm text-foreground/60">
            Ainda não possui conta? <Link href="/signup" className="text-accent">Criar conta</Link>
          </p>
        </form>
      </section>
      <section className="hidden items-center justify-center border-l border-white/8 bg-white/[0.02] lg:flex">
        <Image src="/mascote-capuz.png" alt="Mascote TK" width={420} height={420} priority />
      </section>
    </main>
  );
}
