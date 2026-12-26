import PricingForm from "@/components/PricingForm";
import { getPricing } from "@/lib/dispatch";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  await requireAdmin();
  const pricing = await getPricing();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950">Tarification</h1>
        <p className="mt-1 text-sm text-slate-600">
          Les nouveaux tarifs s'appliquent immédiatement aux estimations et aux courses suivantes.
        </p>
      </div>
      <section className="rounded-3xl bg-white p-8 shadow-sm">
        <PricingForm defaults={pricing} />
      </section>
    </div>
  );
}
