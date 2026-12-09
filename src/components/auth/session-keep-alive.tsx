"use client"

import { useEffect } from "react"
import { createBrowserSupabase } from "@/lib/supabase/browser"

/** Keeps the Supabase refresh token alive while the tab is open; no auto sign-out. */
export function SessionKeepAlive() {
  useEffect(() => {
    let cancelled = false
    let subscription: { unsubscribe: () => void } | undefined

    try {
      const supabase = createBrowserSupabase()
      const refresh = () => {
        if (cancelled) return
        void supabase.auth.getSession().catch(() => {})
      }
      subscription = supabase.auth.onAuthStateChange(() => {}).data.subscription
      refresh()
      const onVisible = () => {
        if (document.visibilityState === "visible") refresh()
      }
      document.addEventListener("visibilitychange", onVisible)
      window.addEventListener("focus", refresh)
      return () => {
        cancelled = true
        subscription?.unsubscribe()
        document.removeEventListener("visibilitychange", onVisible)
        window.removeEventListener("focus", refresh)
      }
    } catch {
      return () => {
        cancelled = true
      }
    }
  }, [])

  return null
}
