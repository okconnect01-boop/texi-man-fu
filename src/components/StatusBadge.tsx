import { RIDE_STATUS_LABELS, RIDE_STATUS_STYLES } from "@/lib/geo";

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${RIDE_STATUS_STYLES[status] ?? "bg-slate-200 text-slate-700"}`}
    >
      {RIDE_STATUS_LABELS[status] ?? status}
    </span>
  );
}
