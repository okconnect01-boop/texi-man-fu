"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/action-types";

const VARIANTS = {
  primary: "bg-teranga text-white hover:bg-teranga-dark",
  success: "bg-soleil text-nuit hover:brightness-95",
  danger: "bg-red-600 text-white hover:bg-red-700",
  ghost: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
};

type Props = {
  action: () => Promise<ActionResult>;
  label: string;
  variant?: keyof typeof VARIANTS;
  confirm?: string;
  className?: string;
  onDone?: (result: ActionResult) => void;
};

export default function ActionButton({ action, label, variant = "primary", confirm, className, onDone }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          setError(null);
          startTransition(async () => {
            const result = await action();
            if (!result.ok) setError(result.error ?? "Une erreur est survenue.");
            onDone?.(result);
          });
        }}
        className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${VARIANTS[variant]} ${className ?? ""}`}
      >
        {pending ? "Patientez…" : label}
      </button>
      {error && (
        <span role="alert" className="mt-1 max-w-xs text-xs text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}
