"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { findArea, isDiscussionKind, type FlagTarget } from "@/lib/community";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export type PostError = "signIn" | "rate" | "short" | "long" | "generic";
export type PostState = { error?: PostError; done?: number; body?: string; title?: string };

const tables: Record<FlagTarget, string> = { comment: "report_comments", discussion: "discussions", reply: "discussion_replies" };

function clean(value: FormDataEntryValue | null) {
  return String(value ?? "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function mapError(error: { code?: string; message?: string }): PostError {
  const message = error.message ?? "";
  if (message.includes("sign_in_required")) return "signIn";
  if (message.includes("rate_limited")) return "rate";
  if (error.code === "23514") return "short";
  return "generic";
}

async function signedInClient() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, user: data.user };
}

export async function postComment(_previous: PostState, formData: FormData): Promise<PostState> {
  const reportId = String(formData.get("reportId") ?? "");
  const body = clean(formData.get("body"));
  if (!reportId) return { error: "generic", body };
  if (body.length < 2) return { error: "short", body };
  if (body.length > 1000) return { error: "long", body };

  const { supabase, user } = await signedInClient();
  if (!user) return { error: "signIn", body };
  const { error } = await supabase.from("report_comments").insert({ report_id: reportId, body });
  if (error) {
    console.error("[community] comment failed:", error.message);
    return { error: mapError(error), body };
  }
  revalidatePath(`/reports/${reportId}`);
  return { done: Date.now() };
}

export async function startDiscussion(_previous: PostState, formData: FormData): Promise<PostState> {
  const area = String(formData.get("area") ?? "");
  const kind = String(formData.get("kind") ?? "discussion");
  const title = clean(formData.get("title")).replace(/\s+/g, " ");
  const body = clean(formData.get("body"));
  if (!findArea(area) || !isDiscussionKind(kind)) return { error: "generic", title, body };
  if (title.length < 5 || body.length < 10) return { error: "short", title, body };
  if (title.length > 120 || body.length > 4000) return { error: "long", title, body };

  const { supabase, user } = await signedInClient();
  if (!user) return { error: "signIn", title, body };
  const { data, error } = await supabase.from("discussions").insert({ area, kind, title, body }).select("id").single();
  if (error || !data) {
    console.error("[community] discussion failed:", error?.message);
    return { error: error ? mapError(error) : "generic", title, body };
  }
  revalidatePath("/neighborhoods", "layout");
  redirect(`/neighborhoods/${area}/${data.id}`);
}

export async function postReply(_previous: PostState, formData: FormData): Promise<PostState> {
  const discussionId = String(formData.get("discussionId") ?? "");
  const area = String(formData.get("area") ?? "");
  const body = clean(formData.get("body"));
  if (!discussionId) return { error: "generic", body };
  if (body.length < 2) return { error: "short", body };
  if (body.length > 2000) return { error: "long", body };

  const { supabase, user } = await signedInClient();
  if (!user) return { error: "signIn", body };
  const { error } = await supabase.from("discussion_replies").insert({ discussion_id: discussionId, body });
  if (error) {
    console.error("[community] reply failed:", error.message);
    return { error: mapError(error), body };
  }
  revalidatePath(`/neighborhoods/${area}/${discussionId}`);
  revalidatePath(`/neighborhoods/${area}`);
  return { done: Date.now() };
}

function targetFrom(formData: FormData) {
  const type = String(formData.get("type") ?? "") as FlagTarget;
  const id = String(formData.get("id") ?? "");
  const path = String(formData.get("path") ?? "/");
  return { type: type in tables ? type : null, id, path: path.startsWith("/") && !path.startsWith("//") ? path : "/" };
}

export async function flagPost(formData: FormData) {
  const { type, id, path } = targetFrom(formData);
  const { supabase, user } = await signedInClient();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (type && id) {
    const { error } = await supabase.from("content_flags").insert({ target_type: type, target_id: id, user_id: user.id });
    if (error && error.code !== "23505") console.error("[community] flag failed:", error.message);
  }
  revalidatePath(path);
  redirect(`${path}${path.includes("?") ? "&" : "?"}flagged=1#${type}-${id}`);
}

export async function deletePost(formData: FormData) {
  const { type, id, path } = targetFrom(formData);
  const { supabase, user } = await signedInClient();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (type && id) {
    const { error } = await supabase.from(tables[type]).delete().eq("id", id);
    if (error) console.error("[community] delete failed:", error.message);
  }
  revalidatePath(path);
  if (type === "discussion") {
    revalidatePath("/neighborhoods", "layout");
    redirect(path.split("/").slice(0, 3).join("/") || "/neighborhoods");
  }
  redirect(path);
}

export async function moderatePost(formData: FormData) {
  const { type, id, path } = targetFrom(formData);
  const hidden = formData.get("hidden") === "true";
  const { supabase, user } = await signedInClient();
  if (!user) redirect("/admin/login");
  if (type && id) {
    const { error } = await supabase.from(tables[type]).update({ hidden }).eq("id", id);
    if (error) console.error("[community] moderation failed:", error.message);
  }
  revalidatePath(path);
  revalidatePath("/neighborhoods", "layout");
  redirect(path);
}
