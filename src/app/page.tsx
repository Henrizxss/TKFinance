import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BarChart3, LockKeyhole, WalletCards } from "lucide-react";

export default function Home() {
  return (
    <main className="relative flex min-h-screen overflow-hidden">
      <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />
      <section className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center justify-center px-6 py-16 lg:flex-row lg:gap-16">
        <div className="max-w-xl text-center lg:text-left">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-accent">
            <LockKeyhole size={15} />
            Seus dados financeiros, protegidos
          </div>
          <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">
            Domine seu dinheiro,
            <span className="block text-primary">sem perder a magia.</span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-foreground/65">
            Uma experiência financeira completa, elegante e feita para transformar
            seus hábitos - com a ajuda do TK.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
            <Link href="/signup" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-[#090b1d] shadow-[0_12px_40px_rgba(155,157,245,.24)] transition-transform hover:-translate-y-0.5">
              Começar agora
              <ArrowRight size={18} />
            </Link>
            <Link href="/login" className="inline-flex h-12 items-center justify-center rounded-xl border border-white/10 bg-white/5 px-6 font-semibold transition-colors hover:bg-white/10">
              Entrar
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-3 gap-3 text-left">
            {[
              [WalletCards, "Contas"],
              [BarChart3, "Relatórios"],
              [LockKeyhole, "Privado"],
            ].map(([Icon, label]) => (
              <div key={String(label)} className="rounded-2xl border border-white/8 bg-white/[0.04] p-4">
                <Icon className="mb-3 text-accent" size={20} />
                <span className="text-sm text-foreground/70">{String(label)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 lg:mt-0">
          <div className="relative rounded-[3rem] border border-white/10 bg-white/[0.035] p-5 shadow-[0_32px_100px_rgba(4,5,24,.55)]">
            <div className="absolute right-8 top-8 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-accent">
              TK está observando
            </div>
            <Image src="/mascote-capuz.png" alt="Mascote TK usando um capuz azul" width={520} height={520} priority className="h-auto w-[19rem] sm:w-[24rem]" />
          </div>
        </div>
      </section>
    </main>
  );
}
