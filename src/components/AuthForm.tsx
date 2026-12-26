"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction, signUpAction, type AuthState } from "@/app/actions/auth";

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none focus:border-teranga focus:ring-2 focus:ring-teranga/20";

export default function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const isSignUp = mode === "sign-up";
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    isSignUp ? signUpAction : signInAction,
    undefined,
  );
  const values = state?.values ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {isSignUp && (
        <fieldset>
          <legend className="text-sm font-medium text-slate-700">Je m'inscris comme</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {[
              { value: "client", title: "Passager", hint: "Réserver des courses" },
              { value: "driver", title: "Chauffeur", hint: "Conduire avec Texi-Man" },
            ].map((opt) => (
              <label
                key={opt.value}
                className="cursor-pointer rounded-xl border border-slate-300 p-3 text-sm has-[:checked]:border-teranga has-[:checked]:bg-teranga/5"
              >
                <input
                  type="radio"
                  name="role"
                  value={opt.value}
                  defaultChecked={(values.role ?? "client") === opt.value}
                  className="mr-2 accent-teranga"
                />
                <span className="font-semibold text-slate-900">{opt.title}</span>
                <span className="mt-1 block text-xs text-slate-500">{opt.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {isSignUp && (
        <label className="block text-sm font-medium text-slate-700">
          Nom complet
          <input name="name" type="text" required defaultValue={values.name ?? ""} autoComplete="name" className={inputClass} />
        </label>
      )}
      <label className="block text-sm font-medium text-slate-700">
        Email
        <input name="email" type="email" required defaultValue={values.email ?? ""} autoComplete="email" className={inputClass} />
      </label>
      {isSignUp && (
        <label className="block text-sm font-medium text-slate-700">
          Téléphone (Sénégal)
          <input
            name="phone"
            type="tel"
            required
            placeholder="+221 77 000 00 00"
            defaultValue={values.phone ?? "+221 "}
            autoComplete="tel"
            className={inputClass}
          />
        </label>
      )}
      <label className="block text-sm font-medium text-slate-700">
        Mot de passe
        <input
          name="password"
          type="password"
          required
          minLength={isSignUp ? 8 : undefined}
          autoComplete={isSignUp ? "new-password" : "current-password"}
          className={inputClass}
        />
        {isSignUp && <span className="mt-1 block text-xs text-slate-500">8 caractères minimum.</span>}
      </label>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-teranga px-4 py-3 font-semibold text-white transition hover:bg-teranga-dark disabled:opacity-60"
      >
        {pending ? "Veuillez patienter…" : isSignUp ? "Créer mon compte" : "Se connecter"}
      </button>

      <p className="text-center text-sm text-slate-600">
        {isSignUp ? (
          <>
            Déjà inscrit ?{" "}
            <Link href="/sign-in" className="font-semibold text-teranga hover:underline">
              Se connecter
            </Link>
          </>
        ) : (
          <>
            Nouveau sur Texi-Man ?{" "}
            <Link href="/sign-up" className="font-semibold text-teranga hover:underline">
              Créer un compte
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
