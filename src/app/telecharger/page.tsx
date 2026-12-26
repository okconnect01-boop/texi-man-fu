import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Télécharger Texi-Man",
  description: "Archive du projet Texi-Man et tutoriel de déploiement.",
};

export default function DownloadPage() {
  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-teranga text-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-6 py-6">
          <Link href="/sign-in" className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-soleil text-lg font-black text-nuit">TM</span>
            <span>
              <span className="block text-lg font-bold leading-none">Texi-Man</span>
              <span className="block text-xs text-white/80">Projet complet + tutoriel</span>
            </span>
          </Link>
          <Link href="/sign-in" className="text-sm font-semibold underline">
            Retour à la connexion
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-8 px-6 py-10">
        <section className="rounded-3xl bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-teranga">Téléchargement</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Récupérer Texi-Man et le déployer</h1>
          <p className="mt-3 text-slate-600">
            L&apos;archive contient le code source, Docker, et le tutoriel pas à pas (local, VPS et Vercel).
            Elle ne contient ni <code>node_modules</code> ni fichier <code>.env</code>.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="/texi-man-projet.zip"
              download
              className="rounded-xl bg-teranga px-5 py-3 font-semibold text-white hover:bg-teranga-dark"
            >
              Télécharger le projet (.zip)
            </a>
            <a
              href="/DEPLOIEMENT.md"
              download
              className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-800 hover:bg-slate-50"
            >
              Tutoriel seul (.md)
            </a>
          </div>
        </section>

        <section className="rounded-3xl bg-white p-8 shadow-sm">
          <h2 className="text-xl font-bold">1. Le plus simple : Docker</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700">
            <li>Installez Docker Desktop, puis décompressez l&apos;archive.</li>
            <li>
              Dans le dossier : <code className="rounded bg-slate-100 px-1.5 py-0.5">docker compose up -d --build</code>
            </li>
            <li>
              Ouvrez <code className="rounded bg-slate-100 px-1.5 py-0.5">http://localhost:3000</code>
            </li>
            <li>Le premier compte créé devient administrateur.</li>
          </ol>
        </section>

        <section className="rounded-3xl bg-white p-8 shadow-sm">
          <h2 className="text-xl font-bold">2. Sans Docker, sur votre ordinateur</h2>
          <pre className="mt-4 overflow-x-auto rounded-2xl bg-nuit p-4 text-sm text-white">{`cp .env.example .env
npm ci
npx drizzle-kit push
npm run dev`}</pre>
          <p className="mt-3 text-sm text-slate-600">
            PostgreSQL doit déjà tourner, avec la base <code>app_db</code>. Adaptez <code>DATABASE_URL</code> dans{" "}
            <code>.env</code>.
          </p>
        </section>

        <section className="rounded-3xl bg-white p-8 shadow-sm">
          <h2 className="text-xl font-bold">3. Mettre en ligne (VPS)</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700">
            <li>Installez Node.js 22, PostgreSQL et Nginx sur Ubuntu.</li>
            <li>Créez la base, copiez le projet, puis <code>cp .env.example .env</code>.</li>
            <li>
              <code>npm ci && npm run build && sh scripts/start-prod.sh</code>
            </li>
            <li>Placez Nginx devant le port 3000. En HTTPS, mettez <code>COOKIE_SECURE=true</code>.</li>
          </ol>
          <p className="mt-4 text-sm text-slate-600">
            Le fichier <code>DEPLOIEMENT.md</code> contient les fichiers systemd et Nginx prêts à copier, plus l&apos;option
            Vercel + Neon.
          </p>
        </section>

        <section className="rounded-3xl bg-soleil/30 p-8">
          <h2 className="text-xl font-bold text-nuit">À savoir</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-800">
            <li>Les comptes de démo de cette prévisualisation ne sont pas dans l&apos;archive.</li>
            <li>Wave et Orange Money sont simulés : aucun débit réel.</li>
            <li>Le site est une web-app responsive, pas une application Android/iOS séparée.</li>
            <li>Santé du serveur : <code>/api/health</code> doit renvoyer <code>{`{"ok":true}`}</code>.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
