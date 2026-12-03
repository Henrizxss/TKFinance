"use client";

import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";
import { useState, type ReactNode } from "react";

export function SubmitButton({
  children,
  pendingText = "Processando...",
  className,
  disabled = false,
}: {
  children: ReactNode;
  pendingText?: string;
  className: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      className={`${className} disabled:cursor-wait disabled:opacity-70`}
    >
      {pending ? (
        <>
          <LoaderCircle aria-hidden="true" size={16} className="animate-spin" />
          <span>{pendingText}</span>
        </>
      ) : children}
      <span className="sr-only" role="status" aria-live="polite">
        {pending ? pendingText : ""}
      </span>
    </button>
  );
}

export function NavigationSubmitButton({
  children,
  pendingText = "Carregando...",
  className,
}: {
  children: ReactNode;
  pendingText?: string;
  className: string;
}) {
  return <NavigationSubmitButtonContent pendingText={pendingText} className={className}>{children}</NavigationSubmitButtonContent>;
}

function NavigationSubmitButtonContent({
  children,
  pendingText,
  className,
}: {
  children: ReactNode;
  pendingText: string;
  className: string;
}) {
  const [pending, setPending] = useState(false);

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      onClick={() => setPending(true)}
      className={`${className} disabled:cursor-wait disabled:opacity-70`}
    >
      {pending ? (
        <>
          <LoaderCircle aria-hidden="true" size={16} className="animate-spin" />
          <span>{pendingText}</span>
        </>
      ) : children}
      <span className="sr-only" role="status" aria-live="polite">
        {pending ? pendingText : ""}
      </span>
    </button>
  );
}
