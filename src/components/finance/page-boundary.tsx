import { Suspense, type ReactNode } from "react";

export function FinancePageBoundary({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1480px] px-4 py-8 sm:px-7 xl:px-10" aria-busy="true">
          <div className="surface-card h-40 animate-pulse" />
          <p role="status" className="sr-only">Carregando página financeira...</p>
        </main>
      }
    >
      {children}
    </Suspense>
  );
}
