import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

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

/** True when the request carries a Supabase auth cookie; lets anonymous visitors skip the auth round-trip. */
export async function hasAuthCookie() {
  return (await cookies()).getAll().some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"));
}

export type CurrentUser = { id: string; email: string; displayName: string | null; showName: boolean; createdAt: string; isAdmin: boolean };

/** The signed-in visitor with their profile, or null. Cheap for anonymous visitors. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!(await hasAuthCookie())) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const [{ data: profile }, { data: admin }] = await Promise.all([
    supabase.from("profiles").select("display_name, show_name").maybeSingle(),
    supabase.from("admins").select("email").maybeSingle(),
  ]);
  return {
    id: user.id,
    email: user.email ?? "",
    displayName: profile?.display_name ?? null,
    showName: Boolean(profile?.show_name),
    createdAt: user.created_at,
    isAdmin: Boolean(admin),
  };
});
