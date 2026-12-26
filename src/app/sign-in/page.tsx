import Link from "next/link";
import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser, homeFor } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-teranga px-6 py-12">
      <section className="w-full max-w-md rounded-3xl bg-white p-8 shadow-[0_24px_60px_rgba(0,0,0,0.25)]">
        <div className="mb-6 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-soleil text-xl font-black text-nuit">
            TM
          </span>
          <h1 className="mt-3 text-3xl font-bold text-nuit">Texi-Man</h1>
          <p className="mt-1 text-sm text-slate-600">Votre VTC à Dakar et au Sénégal. Connectez-vous pour continuer.</p>
        </div>
        <AuthForm mode="sign-in" />
      </section>
      <Link href="/telecharger" className="text-sm font-semibold text-white underline">
        Télécharger le projet et le tutoriel de déploiement
      </Link>
    </main>
  );
}
