"use client"

import { useEffect, useState } from "react"
import { requestRegistrationAccess } from "@/app/actions/public"
import type { RegistrationAccessSnapshot } from "@/server/registration-access"

const SESSION_KEY = "sovereign-register-session"

function ensureSessionKey(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY)
    if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing
    const created = crypto.randomUUID()
    sessionStorage.setItem(SESSION_KEY, created)
    return created
  } catch {
    return crypto.randomUUID()
  }
}

function tabIsVisible(): boolean {
  if (typeof document === "undefined") return false
  return document.visibilityState === "visible"
}

function pollDelay(mode: RegistrationAccessSnapshot["mode"], heartbeat: boolean): number {
  if (mode === "checkout") return 10000
  if (!heartbeat) return 15000
  if (mode === "queued") return 2500
  if (mode === "admitted") return 12000
  if (mode === "open") return 30000
  return 8000
}

export function RegistrationAccessGate({
  children,
  currentSlabName = "First Slab",
}: {
  children: (access: RegistrationAccessSnapshot & { sessionKey: string }) => React.ReactNode
  /** Active first-slab name for loading / full copy (e.g. First Slab). */
  currentSlabName?: string
}) {
  const [sessionKey, setSessionKey] = useState("")
  const [access, setAccess] = useState<RegistrationAccessSnapshot | null>(null)

  useEffect(() => {
    setSessionKey(ensureSessionKey())
  }, [])

  useEffect(() => {
    if (!sessionKey) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let inFlight = false

    async function poll(forceHeartbeat?: boolean) {
      if (cancelled || inFlight) return
      inFlight = true
      const heartbeat = forceHeartbeat === true || tabIsVisible()
      try {
        const next = await requestRegistrationAccess({ sessionKey, heartbeat })
        if (cancelled) return
        setAccess((previous) => {
          // Keep any working gate (including queued) across transient RPC/rate-limit blips.
          if (
            previous &&
            next.mode === "closed" &&
            /could not be checked|refresh the page/i.test(next.message ?? "")
          ) {
            return previous
          }
          return next
        })
        timer = setTimeout(() => {
          void poll()
        }, pollDelay(next.mode, heartbeat || next.mode === "checkout"))
      } catch {
        if (cancelled) return
        timer = setTimeout(() => {
          void poll()
        }, 5000)
      } finally {
        inFlight = false
      }
    }

    function onVisibility() {
      if (timer) clearTimeout(timer)
      void poll(tabIsVisible())
    }

    void poll(true)
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("focus", onVisibility)

    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("focus", onVisibility)
    }
  }, [sessionKey])

  const slabLabel = access?.slabName?.trim() || currentSlabName

  if (!sessionKey || !access) {
    return (
      <div className="panel p-6">
        <p className="font-serif text-2xl">Loading {currentSlabName}…</p>
        <p className="mt-2 text-sm text-ivory/80">Checking whether {currentSlabName} is still available.</p>
      </div>
    )
  }

  if (access.mode === "full" || access.mode === "closed") {
    return (
      <div className="panel p-6">
        <p className="font-serif text-2xl md:text-3xl">
          {access.mode === "full" ? `${slabLabel} is full` : "Registration unavailable"}
        </p>
        <p className="mt-3 text-sm text-ivory/80">
          {access.message ??
            (access.mode === "full"
              ? `${slabLabel} registration is full. Further slabs will open later.`
              : "Registration is not open right now.")}
        </p>
      </div>
    )
  }

  // Queue / admitted / checkout holds are disabled for now — treat them as open form access.
  if (access.mode === "queued" || access.mode === "queue" || access.mode === "admitted" || access.mode === "checkout") {
    return (
      <div className="min-w-0 max-w-full">
        {children({ ...access, mode: "open", requiresToken: false, sessionKey })}
      </div>
    )
  }

  return (
    <div className="min-w-0 max-w-full">
      {children({ ...access, sessionKey })}
    </div>
  )
}
