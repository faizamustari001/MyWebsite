import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) throw new Error("Supabase configuration is missing.");

export const supabase = createClient(url, publishableKey, {
  auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: true },
});
