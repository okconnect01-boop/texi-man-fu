"use server";

import { redirect } from "next/navigation";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { driverProfiles, users } from "@/db/schema";
import { createSession, destroySession, hashPassword, homeFor, normalizeRole, verifyPassword, type Role } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export type AuthState = { error?: string; values?: Record<string, string> } | undefined;

export async function signInAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "L'email et le mot de passe sont obligatoires.", values: { email } };
  }

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Email ou mot de passe incorrect.", values: { email } };
  }
  if (user.blocked) {
    return { error: "Ce compte est suspendu. Contactez l'administration Texi-Man.", values: { email } };
  }

  await createSession(user.id);
  await logAudit(user.id, "auth.sign_in");
  redirect(homeFor(normalizeRole(user.role)));
}

export async function signUpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const requestedRole = String(formData.get("role") ?? "client");
  const values = { name, email, phone, role: requestedRole };

  if (!name || !email || !phone || !password) {
    return { error: "Tous les champs sont obligatoires.", values };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Veuillez saisir une adresse email valide.", values };
  }
  if (!/^\+?[0-9][0-9 ]{7,19}$/.test(phone)) {
    return { error: "Numéro de téléphone invalide (ex. +221 77 000 00 00).", values };
  }
  if (password.length < 8) {
    return { error: "Le mot de passe doit contenir au moins 8 caractères.", values };
  }

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) {
    return { error: "Un compte existe déjà avec cet email.", values };
  }

  // The very first account becomes the platform admin; others pick client or driver.
  const [{ total }] = await db.select({ total: count() }).from(users);
  const role: Role = total === 0 ? "admin" : requestedRole === "driver" ? "driver" : "client";

  const [created] = await db
    .insert(users)
    .values({ name, email, phone, passwordHash: await hashPassword(password), role })
    .returning({ id: users.id });

  if (role === "driver") {
    await db.insert(driverProfiles).values({ userId: created.id });
  }

  await createSession(created.id);
  await logAudit(created.id, "auth.sign_up", `role=${role}`);
  redirect(homeFor(role));
}

export async function signOutAction(): Promise<void> {
  await destroySession();
  redirect("/sign-in");
}
