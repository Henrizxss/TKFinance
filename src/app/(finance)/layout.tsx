import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { auth } from "@/auth";
import { AppShell } from "@/components/finance/app-shell";

async function AuthenticatedApp({ children }: { children: ReactNode }) {
  await connection();
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <AppShell userName={session.user.name ?? "TKFinance"} userEmail={session.user.email ?? ""}>
      {children}
    </AppShell>
  );
}

export default function FinanceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" aria-label="Carregando área financeira" />}>
      <AuthenticatedApp>{children}</AuthenticatedApp>
    </Suspense>
  );
}
