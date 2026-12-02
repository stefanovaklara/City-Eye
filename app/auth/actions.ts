"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getCurrentUser } from "@/lib/supabase-server";

export type AuthError = "invalid" | "notConfirmed" | "exists" | "weak" | "email" | "name" | "rate" | "generic";
export type AuthState = { error?: AuthError; email?: string; done?: boolean };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function origin() {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
  return site ?? "http://localhost:3000";
}

function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/profile";
}

function mapError(error: { status?: number; code?: string; message: string }): AuthError {
  const code = error.code ?? "";
  if (error.status === 429 || code.includes("rate_limit")) return "rate";
  if (code === "email_not_confirmed") return "notConfirmed";
  if (code === "user_already_exists" || code === "email_exists") return "exists";
  if (code === "weak_password") return "weak";
  if (code === "invalid_credentials" || error.status === 400) return "invalid";
  return "generic";
}

export async function signInAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!EMAIL.test(email)) return { error: "email", email };
  if (!password) return { error: "invalid", email };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: mapError(error), email };
  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")));
}

export async function signUpAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("displayName") ?? "").replace(/\s+/g, " ").trim();
  const showName = formData.get("showName") === "on";
  if (!EMAIL.test(email)) return { error: "email", email };
  if (password.length < 8) return { error: "weak", email };
  if (displayName && (displayName.length < 2 || displayName.length > 40)) return { error: "name", email };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${await origin()}/auth/callback?next=/profile`,
      data: displayName ? { display_name: displayName } : {},
    },
  });
  if (error) return { error: mapError(error), email };
  // Supabase hides whether an email is taken: an existing account comes back without identities.
  if (data.user && data.user.identities?.length === 0) return { error: "exists", email };

  if (data.session) {
    if (showName) await supabase.from("profiles").update({ show_name: true }).eq("id", data.user!.id);
    revalidatePath("/", "layout");
    redirect("/profile");
  }
  return { done: true, email };
}

export async function forgotPasswordAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!EMAIL.test(email)) return { error: "email", email };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/callback?next=/profile/password` });
  if (error && mapError(error) === "rate") return { error: "rate", email };
  // Always report success so nobody can probe which emails have accounts.
  return { done: true, email };
}

export async function updatePasswordAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "weak" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: mapError(error) === "weak" ? "weak" : "generic" };
  return { done: true };
}

export async function updateProfileAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/profile");
  const displayName = String(formData.get("displayName") ?? "").replace(/\s+/g, " ").trim();
  if (displayName && (displayName.length < 2 || displayName.length > 40)) return { error: "name" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, display_name: displayName || null, show_name: formData.get("showName") === "on", updated_at: new Date().toISOString() });
  if (error) return { error: "generic" };
  revalidatePath("/profile");
  return { done: true };
}

export type DeleteState = { error?: "confirm" | "generic" };

/** Deletes the signed-in person's account (see supabase/delete-account.sql). */
export async function deleteAccountAction(_previous: DeleteState, formData: FormData): Promise<DeleteState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/profile");
  const typed = String(formData.get("confirm") ?? "").trim().toLocaleUpperCase();
  if (typed !== "DELETE" && typed !== "ИЗБРИШИ") return { error: "confirm" };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: "generic" };

  // The account is gone; clear the session cookies too.
  await supabase.auth.signOut().catch(() => {});
  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
