import Image from "next/image";
import Link from "next/link";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Sparkles, WalletCards } from "lucide-react";
import { ThemeToggle } from "@/components/finance/theme-toggle";

const highlights = [
  {
    icon: ArrowDownLeft,
    title: "Receitas e despesas",
    description: "Registre movimentações e acompanhe o mês com clareza.",
  },
  {
    icon: WalletCards,
    title: "Suas contas",
    description: "Reúna saldos e movimentações em um só lugar.",
  },
  {
    icon: ArrowUpRight,
    title: "Planos financeiros",
    description: "Construa, passo a passo, uma vida financeira mais leve.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3" aria-label="TKFinance, início">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <WalletCards size={21} />
          </span>
          <span className="text-lg font-semibold tracking-tight">TK<span className="text-primary">Finance</span></span>
        </Link>
        <nav className="flex items-center gap-3">
          <span className="hidden items-center gap-2 text-sm text-foreground/50 sm:flex">
            <span className="size-1.5 rounded-full bg-positive" />
            Seu espaço financeiro
          </span>
          <ThemeToggle />
          <Link href="/login" className="rounded-xl px-4 py-2.5 text-sm font-medium text-foreground/75 transition-colors hover:bg-[var(--surface-strong)] hover:text-foreground">
            Entrar
          </Link>
        </nav>
      </header>

      <section className="relative mx-auto grid min-h-[calc(100svh-88px)] max-w-7xl items-center gap-12 px-6 pb-12 pt-8 lg:grid-cols-[1.1fr_0.9fr] lg:px-10 lg:pb-20 lg:pt-0">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.08] px-4 py-2 text-sm text-accent">
            <Sparkles size={15} />
            Finanças com mais clareza, no seu ritmo
          </div>
          <h1 className="text-[clamp(2.8rem,6vw,5.4rem)] font-semibold leading-[1.04] tracking-[-0.055em]">
            Seu dinheiro.
            <span className="mt-1 block bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Suas escolhas.
            </span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-7 text-foreground/60 sm:text-lg sm:leading-8">
            Organize contas, acompanhe receitas e despesas e enxergue melhor
            para onde seu dinheiro está indo — tudo em um espaço feito para você.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/signup" className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-[#090b1d] shadow-[0_12px_40px_rgba(155,157,245,.2)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_48px_rgba(155,157,245,.3)]">
              Criar minha conta
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link href="/login" className="inline-flex h-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 font-medium transition-colors hover:bg-[var(--surface-strong)]">
              Já tenho uma conta
            </Link>
          </div>
          <p className="mt-4 text-xs text-foreground/40">Gratuito para começar. Seus dados são privados.</p>
        </div>

        <div className="relative flex min-h-[320px] items-center justify-center lg:min-h-[500px]">
          <div className="absolute right-[8%] top-[12%] size-72 rounded-full bg-primary/[0.12] blur-[90px]" />
          <div className="absolute bottom-[8%] left-[5%] size-52 rounded-full bg-danger/[0.08] blur-[80px]" />
          <div className="relative w-full max-w-[410px] rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-lg sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent/75">Seu companheiro</p>
                <p className="mt-2 text-xl font-semibold">Um passo de cada vez.</p>
              </div>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-strong)] text-accent">
                <Sparkles size={16} />
              </span>
            </div>
            <div className="mt-5 flex items-center justify-center">
              <Image
                src="/mascote-capuz.png"
                alt="Mascote TK de capuz, acompanhando sua jornada financeira"
                width={220}
                height={220}
                priority
                className="h-auto w-40 sm:w-44"
              />
            </div>
            <div className="mt-2 border-t border-[var(--border)] pt-5">
              <p className="text-sm leading-6 text-foreground/55">
                O TK está por perto para deixar a organização financeira mais acolhedora.
              </p>
            </div>
          </div>
          <div className="absolute -bottom-2 left-2 right-2 grid grid-cols-3 gap-3 sm:left-0 sm:right-0">
            {highlights.map(({ icon: Icon, title }) => (
              <div key={title} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-center shadow-sm">
                <Icon className="mx-auto mb-2 text-accent" size={17} />
                <span className="text-[11px] font-medium text-foreground/65 sm:text-xs">{title}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
