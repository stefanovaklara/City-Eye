import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

// The "check your email" screen polls this. Confirming the link can happen in
// another tab, or in the installed app, so this page has no way of knowing on
// its own that the account is ready.
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return NextResponse.json(
    { signedIn: Boolean(data.user) },
    { headers: { "cache-control": "no-store" } },
  );
}
