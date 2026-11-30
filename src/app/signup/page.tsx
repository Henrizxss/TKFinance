import Image from "next/image";
import Link from "next/link";
import { signup } from "./actions";

export default function SignupPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_420px]">
      <section className="hidden items-center justify-center border-r border-white/8 bg-white/[0.02] lg:flex">
        <div className="text-center">
          <Image src="/mascote-capuz.png" alt="Mascote TK" width={420} height={420} priority />
          <p className="mt-2 text-sm text-accent">Novo ciclo. Novas possibilidades.</p>
        </div>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <form action={signup} className="w-full max-w-sm space-y-5">
          <div>
            <p className="mb-2 text-sm font-semibold text-primary">TKFinance</p>
            <h1 className="text-3xl font-semibold">Crie sua conta</h1>
            <p className="mt-2 text-sm text-foreground/60">Comece a organizar suas finanças.</p>
          </div>
          <label className="block space-y-2 text-sm">
            Nome
            <input name="name" required minLength={2} maxLength={80} className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 outline-none focus:border-primary" />
          </label>
          <label className="block space-y-2 text-sm">
            E-mail
            <input name="email" type="email" required className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 outline-none focus:border-primary" />
          </label>
          <label className="block space-y-2 text-sm">
            Senha
            <input name="password" type="password" required minLength={8} maxLength={72} className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 outline-none focus:border-primary" />
          </label>
          <button type="submit" className="h-12 w-full rounded-xl bg-primary font-semibold text-[#090b1d]">Criar conta</button>
          <p className="text-center text-sm text-foreground/60">
            Já possui conta? <Link href="/login" className="text-accent">Entrar</Link>
          </p>
        </form>
      </section>
    </main>
  );
}
