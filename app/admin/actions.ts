"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAdmin } from "@/lib/supabase-server";

export type LoginState = { error?: "invalid" | "notAdmin" | "generic"; email?: string };

export async function signIn(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "invalid", email };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.status === 400 ? "invalid" : "generic", email };

  const { data: admin } = await supabase.from("admins").select("email").maybeSingle();
  if (!admin) {
    await supabase.auth.signOut();
    return { error: "notAdmin", email };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

const statuses = new Set(["open", "in_progress", "resolved"]);

function backTo(formData: FormData, id: string) {
  const back = String(formData.get("back") ?? "");
  const params = new URLSearchParams(back.startsWith("?") ? back.slice(1) : back);
  params.set("saved", id);
  return `/admin?${params.toString()}`;
}

export async function updateStatus(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const { supabase, isAdmin } = await getAdmin();
  if (!isAdmin) redirect("/admin/login");
  if (!id || !statuses.has(status)) redirect(backTo(formData, id));

  const { error } = await supabase.from("reports").update({ status, status_changed_at: new Date().toISOString() }).eq("id", id);
  if (error) console.error("[admin] status update failed:", error.message);
  revalidatePath("/admin");
  redirect(backTo(formData, id));
}

export async function setHidden(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const hidden = formData.get("hidden") === "true";
  const { supabase, isAdmin } = await getAdmin();
  if (!isAdmin) redirect("/admin/login");
  if (!id) redirect(backTo(formData, id));

  const { error } = await supabase.from("reports").update({ hidden }).eq("id", id);
  if (error) console.error("[admin] hide toggle failed:", error.message);
  revalidatePath("/admin");
  redirect(backTo(formData, id));
}
