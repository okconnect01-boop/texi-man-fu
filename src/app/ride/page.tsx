import Link from "next/link";
import { and, eq, inArray } from "drizzle-orm";
import BookingForm from "@/components/BookingForm";
import PageShell from "@/components/PageShell";
import { db } from "@/db";
import { rides } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { PAYMENT_METHODS, ZONES } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function BookRidePage() {
  const user = await requireRole(["client"]);
  const [active] = await db
    .select({ id: rides.id })
    .from(rides)
    .where(and(eq(rides.clientId, user.id), inArray(rides.status, ["searching", "accepted", "in_progress"])))
    .limit(1);

  return (
    <PageShell user={user}>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-950">Où allez-vous ?</h1>
          <p className="mt-1 text-sm text-slate-600">
            Choisissez votre trajet à Dakar. Le tarif est calculé en FCFA avant de confirmer.
          </p>
        </div>

        {active && (
          <Link
            href={`/rides/${active.id}`}
            className="block rounded-2xl bg-soleil px-5 py-4 font-semibold text-nuit shadow-sm"
          >
            Vous avez une course en cours → Suivre ma course
          </Link>
        )}

        <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
          <BookingForm zones={ZONES} paymentMethods={[...PAYMENT_METHODS]} />
        </section>
      </div>
    </PageShell>
  );
}
