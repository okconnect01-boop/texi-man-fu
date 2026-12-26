"use client";

export default function ConfirmButton({
  action,
  message,
  label,
  className,
}: {
  action: () => Promise<void>;
  message: string;
  label: string;
  className?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      <button
        type="submit"
        className={className ?? "rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"}
      >
        {label}
      </button>
    </form>
  );
}
