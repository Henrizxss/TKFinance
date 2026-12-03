"use client";

import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";

type Props = {
  children: React.ReactNode;
  message: string;
  className?: string;
};

export function ConfirmDeleteButton({ children, message, className }: Props) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`${className ?? ""} disabled:cursor-wait disabled:opacity-70`}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {pending ? (
        <>
          <LoaderCircle aria-hidden="true" size={14} className="animate-spin" />
          Excluindo...
        </>
      ) : children}
      <span className="sr-only" role="status" aria-live="polite">
        {pending ? "Excluindo..." : ""}
      </span>
    </button>
  );
}
