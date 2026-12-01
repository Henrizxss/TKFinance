import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  ChartNoAxesCombined,
  CircleDollarSign,
  CreditCard,
  Settings2,
  ShieldCheck,
  Tags,
  Target,
  Wallet,
} from "lucide-react";
import { FinancePageBoundary } from "@/components/finance/page-boundary";

const guides = [
  {
    number: "01",
    title: "Configure suas contas",
    description: "Cadastre uma conta ou carteira e informe o saldo inicial. O saldo exibido é atualizado pelas movimentações confirmadas.",
    href: "/accounts",
    label: "Abrir contas e cartões",
    icon: Wallet,
    steps: ["Escolha Adicionar conta.", "Informe nome, tipo e saldo inicial.", "Edite os dados pelo menu Gerenciar conta."],
  },
  {
    number: "02",
    title: "Crie categorias",
    description: "Categorias ajudam a entender para onde o dinheiro vai e de onde vem. Cada categoria pertence a receitas ou despesas.",
    href: "/categories",
    label: "Organizar categorias",
    icon: Tags,
    steps: ["Escolha um nome e tipo.", "Selecione uma cor para facilitar a leitura.", "Use a mesma categoria nas transações e nos orçamentos."],
  },
  {
    number: "03",
    title: "Registre transações",
    description: "Adicione receitas e despesas manualmente, selecione a conta e, se quiser, uma categoria. Você pode buscar, filtrar, ordenar, editar ou excluir lançamentos.",
    href: "/transactions",
    label: "Ver transações",
    icon: ArrowLeftRight,
    steps: ["Selecione Adicionar transação.", "Preencha descrição, tipo, valor, conta e data.", "Use os filtros para localizar; abra Editar transação para corrigir um lançamento."],
  },
  {
    number: "04",
    title: "Acompanhe o orçamento",
    description: "Defina um limite mensal para cada categoria de despesa. O progresso considera despesas confirmadas daquele mês.",
    href: "/budgets",
    label: "Planejar orçamento",
    icon: CircleDollarSign,
    steps: ["Crie ao menos uma categoria de despesa.", "Crie um orçamento e escolha mês e ano.", "Informe os limites desejados; deixe em branco as categorias que não quer incluir."],
  },
  {
    number: "05",
    title: "Defina metas",
    description: "Acompanhe um objetivo e registre contribuições para atualizar o progresso. Ao atingir o valor definido, a meta fica concluída.",
    href: "/budgets",
    label: "Ver metas",
    icon: Target,
    steps: ["Crie uma meta com nome e valor desejado.", "Adicione contribuições conforme economizar.", "Edite ou exclua a meta quando seus planos mudarem."],
  },
  {
    number: "06",
    title: "Leia seus relatórios",
    description: "Veja a evolução mensal de receitas e despesas e a distribuição dos gastos por categoria, usando lançamentos confirmados.",
    href: "/reports",
    label: "Abrir relatórios",
    icon: ChartNoAxesCombined,
    steps: ["Registre transações para alimentar os gráficos.", "Compare o fluxo dos últimos 12 meses.", "Use categorias para obter uma distribuição mais útil."],
  },
];

export default function TutorialPage() {
  return (
    <FinancePageBoundary>
      <main className="mx-auto w-full max-w-[1180px] px-4 pb-12 pt-6 sm:px-7 sm:pt-8 xl:px-10">
        <section className="surface-card mb-6 overflow-hidden">
          <div className="finance-gradient relative flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="relative z-10 max-w-2xl">
              <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-primary">
                <BookOpen size={15} /> Guia rápido
              </p>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-[30px]">Bem-vindo ao TKFinance</h1>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                Comece pelo básico e organize suas finanças em poucos passos. Seus dados são registrados manualmente e ficam separados por usuário.
              </p>
              <Link href="/dashboard" className="finance-primary-action mt-5 inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold">
                Ir para a visão geral <ArrowRight size={16} />
              </Link>
            </div>
            <Image
              src="/mascote-capuz.png"
              alt="Mascote do TKFinance"
              width={88}
              height={88}
              priority
              className="relative z-10 size-20 shrink-0 rounded-2xl object-cover sm:size-[88px]"
            />
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          {guides.map(({ number, title, description, href, label, icon: Icon, steps }) => (
            <section key={number} className="surface-card p-5 sm:p-6">
              <header className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon size={19} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold tracking-[0.12em] text-primary">PASSO {number}</p>
                  <h2 className="mt-1 text-base font-semibold">{title}</h2>
                </div>
              </header>
              <p className="mt-3 text-xs leading-5 text-[var(--muted)]">{description}</p>
              <ol className="mt-4 space-y-2">
                {steps.map((step, index) => (
                  <li key={step} className="flex gap-2 text-xs leading-5">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface-strong)] text-[10px] font-medium text-[var(--muted)]">{index + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <Link href={href} className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline">
                {label} <ArrowRight size={14} />
              </Link>
            </section>
          ))}
        </div>

        <section className="surface-card mt-5 p-5 sm:p-6">
          <header className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Settings2 size={18} /></span>
            <div>
              <h2 className="text-sm font-semibold">Personalize e mantenha tudo em ordem</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">Algumas dicas úteis para o dia a dia.</p>
            </div>
          </header>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border)] bg-background p-4">
              <h3 className="text-xs font-semibold">Aparência</h3>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">Use o botão de tema no topo ou abra Configurações para alternar entre modo claro e escuro. A escolha fica salva neste navegador.</p>
              <Link href="/settings" className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-primary">Abrir configurações <ArrowRight size={13} /></Link>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-background p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold"><ShieldCheck size={15} /> Contas e exclusões</h3>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">Uma conta com movimentações é arquivada em vez de excluída para preservar o histórico. Categorias e cartões vinculados também são protegidos contra exclusão.</p>
              <p className="mt-3 text-xs leading-5 text-[var(--muted)]">O TKFinance não se conecta ao banco: cadastre suas contas e lançamentos manualmente.</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-background p-4 sm:col-span-2">
              <h3 className="flex items-center gap-2 text-xs font-semibold"><CreditCard size={15} /> Sobre relatórios e saldos</h3>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                Os relatórios consideram movimentações confirmadas. Transferências entre contas não são tratadas como receita ou despesa. O saldo de uma conta combina o saldo inicial com as movimentações registradas.
              </p>
            </div>
          </div>
        </section>
      </main>
    </FinancePageBoundary>
  );
}
