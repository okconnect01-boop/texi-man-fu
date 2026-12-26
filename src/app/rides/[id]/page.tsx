import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "@/components/PageShell";
import RideTracker from "@/components/RideTracker";
import { requireUser } from "@/lib/auth";
import { loadRideView } from "@/lib/rides";

export const dynamic = "force-dynamic";

export default async function RideDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const rideId = Number(id);
  if (!Number.isInteger(rideId)) notFound();

  const view = await loadRideView(rideId, user);
  if (!view) notFound();

  const back = user.role === "driver" ? "/driver" : user.role === "admin" ? "/admin/rides" : "/rides";

  return (
    <PageShell user={user}>
      <div className="space-y-4">
        <Link href={back} className="text-sm font-medium text-teranga hover:underline">
          ← Retour
        </Link>
        <RideTracker initial={view} />
      </div>
    </PageShell>
  );
}
