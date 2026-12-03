import { LoaderCircle } from "lucide-react";

export default function FinanceLoading() {
  return (
    <main
      className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-8"
      aria-label="Carregando área financeira"
      aria-busy="true"
    >
      <div className="flex items-center gap-3">
        <LoaderCircle aria-hidden="true" size={18} className="animate-spin text-primary" />
        <p role="status" className="text-sm font-medium text-[var(--muted)]">Carregando seus dados...</p>
      </div>
      <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--border)]" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="surface-card h-28 animate-pulse" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="surface-card h-72 animate-pulse" />
        <div className="surface-card h-72 animate-pulse" />
      </div>
      <div className="surface-card h-64 animate-pulse" />
    </main>
  );
}
