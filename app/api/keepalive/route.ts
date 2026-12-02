import { supabase } from "@/lib/supabase";

// Called once a day by Vercel Cron (see vercel.json). A tiny read keeps the free Supabase
// project from being paused after 7 days without activity.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return Response.json({ ok: false, error: "Supabase is not configured" }, { status: 500 });
  }

  const { count, error } = await supabase.from("reports").select("id", { count: "exact", head: true });
  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 502 });
  }
  return Response.json({ ok: true, reports: count, at: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}
