import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  // Don't crash the build (e.g. on Vercel before env vars are added); pages show their "not available" state instead.
  console.warn(
    "[CityEye] Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (in .env.local locally, or in your host's project settings).",
  );
}

export const supabase = createClient(
  supabaseUrl || "https://supabase-not-configured.invalid",
  supabaseAnonKey || "missing-anon-key",
);
