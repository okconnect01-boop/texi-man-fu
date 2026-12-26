import { eq } from "drizzle-orm";
import { db } from "@/db";
import { driverProfiles } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Driver GPS heartbeat. Accepts coordinates inside Senegal only. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "driver") {
    return Response.json({ error: "Accès refusé" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const lat = Number(body?.lat);
  const lng = Number(body?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 12 || lat > 17 || lng < -18 || lng > -11) {
    return Response.json({ error: "Position invalide" }, { status: 400 });
  }

  const updated = await db
    .update(driverProfiles)
    .set({ lat, lng, locationUpdatedAt: new Date() })
    .where(eq(driverProfiles.userId, user.id))
    .returning({ id: driverProfiles.id });

  if (updated.length === 0) return Response.json({ error: "Profil introuvable" }, { status: 404 });
  return Response.json({ ok: true });
}
