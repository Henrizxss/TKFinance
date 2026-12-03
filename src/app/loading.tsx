import { LoaderCircle } from "lucide-react";

export default function Loading() {
  return (
    <main className="mx-auto flex min-h-[50svh] max-w-7xl flex-col items-center justify-center gap-4 px-6 text-center" aria-busy="true">
      <LoaderCircle aria-hidden="true" size={24} className="animate-spin text-primary" />
      <p role="status" className="text-sm font-medium text-[var(--muted)]">Carregando o TKFinance...</p>
      <div className="h-1 w-40 overflow-hidden rounded-full bg-[var(--surface-strong)]">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
      </div>
    </main>
  );
}
