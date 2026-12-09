"use client"

import { useEffect } from "react"
import { createBrowserSupabase } from "@/lib/supabase/browser"

/** Keeps the Supabase refresh token alive while the tab is open; no auto sign-out. */
export function SessionKeepAlive() {
  useEffect(() => {
    let cancelled = false
    const supabase = createBrowserSupabase()

    const refresh = () => {
      if (cancelled) return
      void supabase.auth.getSession()
    }

    const { data } = supabase.auth.onAuthStateChange(() => {
      // Subscription keeps the client’s auto-refresh timer registered.
    })

    refresh()
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh()
    }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("focus", refresh)

    return () => {
      cancelled = true
      data.subscription.unsubscribe()
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("focus", refresh)
    }
  }, [])

  return null
}
