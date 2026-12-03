"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings2,
  Tags,
  Target,
  Wallet,
  X,
} from "lucide-react";
import { useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { logout } from "@/app/(finance)/dashboard/actions";
import { ThemeToggle } from "./theme-toggle";
import { SubmitButton } from "./submit-button";

const links = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard },
  { href: "/transactions", label: "Transações", icon: ArrowLeftRight },
  { href: "/categories", label: "Categorias", icon: Tags },
  { href: "/accounts", label: "Contas e cartões", icon: CreditCard },
  { href: "/reports", label: "Relatórios", icon: BarChart3 },
  { href: "/budgets", label: "Orçamentos e metas", icon: Target },
  { href: "/tutorial", label: "Tutorial", icon: BookOpen },
];

export function AppShell({
  children,
  userName,
  userEmail,
}: {
  children: ReactNode;
  userName: string;
  userEmail: string;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const navigationPending = pendingPath !== null && pendingPath !== pathname;
  const active = links.find((link) => pathname === link.href)?.label ?? "Configurações";
  const shortName = userName.trim().split(/\s+/)[0] || "Minha conta";

  function startNavigation(href: string, event: ReactMouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    setPendingPath(pathname === href ? null : href);
    setMobileMenuOpen(false);
  }

  return (
    <div className="finance-shell min-h-dvh bg-background text-foreground">
      {navigationPending && (
        <div className="finance-navigation-progress" role="status" aria-live="polite">
          <span className="sr-only">Carregando página...</span>
          <span className="finance-navigation-progress__bar" />
        </div>
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-[var(--border)] bg-[var(--sidebar)] transition-[width] duration-200 lg:flex lg:flex-col ${
          collapsed ? "w-[76px]" : "w-[248px]"
        }`}
      >
        <div className={`flex h-[76px] items-center border-b border-[var(--border)] ${collapsed ? "justify-center px-3" : "justify-between px-5"}`}>
          <Link href="/dashboard" className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <Wallet size={19} />
            </span>
            {!collapsed && <span className="truncate text-[15px] font-semibold tracking-tight">TK<span className="text-primary">Finance</span></span>}
          </Link>
          {!collapsed && (
            <button type="button" aria-label="Recolher menu" onClick={() => setCollapsed(true)} className="rounded-lg p-2 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5">
              <ChevronLeft size={17} />
            </button>
          )}
        </div>
        {collapsed && (
          <button type="button" aria-label="Expandir menu" onClick={() => setCollapsed(false)} className="mx-auto mt-3 rounded-lg p-2 text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5">
            <ChevronRight size={17} />
          </button>
        )}
        <nav aria-label="Navegação principal" className={`flex-1 space-y-1 py-6 ${collapsed ? "px-3" : "px-3"}`}>
          {links.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
            return (
              <Link
                key={href}
                href={href}
                onClick={(event) => startNavigation(href, event)}
                title={collapsed ? label : undefined}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[13px] transition-colors ${
                  isActive
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-[var(--muted)] hover:bg-black/[0.04] hover:text-foreground dark:hover:bg-white/[0.045]"
                } ${collapsed ? "justify-center px-0" : ""}`}
              >
                <Icon size={18} strokeWidth={1.8} />
                {!collapsed && <span className="truncate">{label}</span>}
              </Link>
            );
          })}
        </nav>
        <div className={`border-t border-[var(--border)] py-4 ${collapsed ? "px-3" : "px-3"}`}>
          <Link
            href="/settings"
            onClick={(event) => startNavigation("/settings", event)}
            title={collapsed ? "Configurações" : undefined}
            className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[13px] transition-colors ${
              pathname === "/settings" ? "bg-primary/10 font-medium text-primary" : "text-[var(--muted)] hover:bg-black/[0.04] hover:text-foreground dark:hover:bg-white/[0.045]"
            } ${collapsed ? "justify-center px-0" : ""}`}
          >
            <Settings2 size={18} strokeWidth={1.8} />
            {!collapsed && "Configurações"}
          </Link>
          <form action={logout} className="mt-1">
            <SubmitButton
              pendingText="Saindo..."
              className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[13px] text-[var(--muted)] transition-colors hover:bg-danger/8 hover:text-danger ${collapsed ? "justify-center px-0" : ""}`}
            >
              <LogOut size={18} strokeWidth={1.8} />
              {!collapsed && "Sair"}
            </SubmitButton>
          </form>
        </div>
        {!collapsed && (
          <div className="flex items-center gap-3 border-t border-[var(--border)] px-4 py-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary">
              {shortName.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium">{shortName}</p>
              <p className="truncate text-[11px] text-[var(--muted)]">{userEmail}</p>
            </div>
          </div>
        )}
      </aside>

      <div className={`min-h-dvh min-w-0 transition-[margin] duration-200 ${collapsed ? "lg:ml-[76px]" : "lg:ml-[248px]"}`}>
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-[var(--border)] bg-background/90 px-4 backdrop-blur-md sm:px-7 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"} onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)] lg:hidden">
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{active}</p>
              <p className="hidden text-[11px] text-[var(--muted)] sm:block">Seu espaço financeiro, organizado.</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <div className="hidden items-center gap-2 border-l border-[var(--border)] pl-3 sm:flex">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{shortName.slice(0, 1).toUpperCase()}</span>
              <span className="max-w-32 truncate text-xs font-medium">{shortName}</span>
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="min-w-0"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Fechar menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-40 bg-black/45 lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="fixed inset-y-0 left-0 z-50 flex w-[min(84vw,300px)] flex-col border-r border-[var(--border)] bg-[var(--sidebar)] p-4 shadow-2xl lg:hidden"
            >
              <div className="flex h-12 items-center justify-between border-b border-[var(--border)] pb-3">
                <span className="font-semibold">TK<span className="text-primary">Finance</span></span>
                <button type="button" aria-label="Fechar menu" onClick={() => setMobileMenuOpen(false)} className="rounded-lg p-2 text-[var(--muted)]"><X size={18} /></button>
              </div>
              <nav aria-label="Navegação móvel" className="flex-1 space-y-1 py-5">
                {links.map(({ href, label, icon: Icon }) => {
                  const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
                  return (
                    <Link key={href} href={href} onClick={(event) => startNavigation(href, event)} className={`flex h-12 items-center gap-3 rounded-xl px-3 text-sm ${isActive ? "bg-primary/10 font-medium text-primary" : "text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"}`}>
                      <Icon size={19} />{label}
                    </Link>
                  );
                })}
                <Link href="/settings" onClick={(event) => startNavigation("/settings", event)} className="flex h-12 items-center gap-3 rounded-xl px-3 text-sm text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/5"><Settings2 size={19} />Configurações</Link>
              </nav>
              <div className="flex items-center gap-3 border-t border-[var(--border)] py-4">
                <Image src="/mascote-capuz.png" alt="" width={40} height={40} className="size-10 rounded-xl object-cover" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{shortName}</p>
                  <p className="truncate text-xs text-[var(--muted)]">{userEmail}</p>
                </div>
              </div>
              <form action={logout}>
                <SubmitButton pendingText="Saindo..." className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-[var(--muted)]">
                  <LogOut size={18} />Sair
                </SubmitButton>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
