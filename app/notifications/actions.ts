"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FollowType } from "@/lib/notifications";
import { createSupabaseServerClient } from "@/lib/supabase-server";

const types: FollowType[] = ["report", "discussion", "area"];

function safePath(value: FormDataEntryValue | null) {
  const path = String(value ?? "/");
  return path.startsWith("/") && !path.startsWith("//") ? path : "/";
}

/** Follow or unfollow a report, a conversation or a neighborhood. */
export async function toggleFollow(formData: FormData) {
  const type = String(formData.get("type") ?? "") as FollowType;
  const id = String(formData.get("id") ?? "").slice(0, 64);
  const path = safePath(formData.get("path"));
  const following = formData.get("following") === "true";
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (types.includes(type) && id) {
    const request = following
      ? supabase.from("follows").delete().eq("target_type", type).eq("target_id", id)
      : supabase.from("follows").insert({ target_type: type, target_id: id, user_id: data.user.id });
    const { error } = await request;
    if (error && error.code !== "23505") console.error("[follow] failed:", error.message);
  }
  revalidatePath(path);
  revalidatePath("/notifications");
}

export async function markAllRead() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login?next=/notifications");
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (error) console.error("[notifications] mark read failed:", error.message);
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}

export async function removeNotification(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login?next=/notifications");
  if (id) {
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) console.error("[notifications] remove failed:", error.message);
  }
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}
