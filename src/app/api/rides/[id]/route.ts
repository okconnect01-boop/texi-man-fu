import { dispatchRide } from "@/lib/dispatch";
import { getCurrentUser } from "@/lib/auth";
import { loadRideView } from "@/lib/rides";

export const dynamic = "force-dynamic";

/** Polled by the client and driver tracking screens every few seconds. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Non authentifié" }, { status: 401 });

  const { id } = await params;
  const rideId = Number(id);
  if (!Number.isInteger(rideId)) return Response.json({ error: "Requête invalide" }, { status: 400 });

  await dispatchRide(rideId);
  const view = await loadRideView(rideId, user);
  if (!view) return Response.json({ error: "Course introuvable" }, { status: 404 });

  return Response.json(view);
}
