import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase client bound to the visitor's auth cookies. Used only for the admin area;
 * public pages keep using the anonymous client in lib/supabase.ts.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://supabase-not-configured.invalid",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "missing-anon-key",
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
          } catch {
            // Called from a Server Component, where cookies are read-only; proxy.ts refreshes the session instead.
          }
        },
      },
    },
  );
}

/** The signed-in user if they are a CityEye admin, otherwise null. */
export async function getAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user?.email) return { supabase, user: null, isAdmin: false } as const;
  const { data } = await supabase.from("admins").select("email").maybeSingle();
  return { supabase, user, isAdmin: Boolean(data) } as const;
}
