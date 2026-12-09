import { createBrowserClient } from "@supabase/ssr"
import { supabasePublishableKey, supabaseUrl } from "@/lib/env"
import { authCookieOptions } from "@/lib/supabase/auth-cookie-options"

export function createBrowserSupabase() {
  const key = supabasePublishableKey()
  if (!key) throw new Error("Supabase publishable key is not configured.")
  return createBrowserClient(supabaseUrl(), key, {
    cookieOptions: authCookieOptions,
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
}
