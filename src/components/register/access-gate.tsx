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
}: {
  children: (access: RegistrationAccessSnapshot & { sessionKey: string }) => React.ReactNode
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

  if (!sessionKey || !access) {
    return (
      <div className="panel p-6">
        <p className="font-serif text-2xl">Opening registration…</p>
        <p className="mt-2 text-sm text-ivory/80">Checking whether Early Bird is still available.</p>
      </div>
    )
  }

  if (access.mode === "full" || access.mode === "closed") {
    return (
      <div className="panel p-6">
        <p className="font-serif text-2xl md:text-3xl">
          {access.mode === "full" ? "Early Bird is full" : "Registration unavailable"}
        </p>
        <p className="mt-3 text-sm text-ivory/80">
          {access.message ??
            (access.mode === "full"
              ? "Early Bird registration is full. Further slabs will open later."
              : "Registration is not open right now.")}
        </p>
      </div>
    )
  }

  if (access.mode === "queued") {
    return (
      <div className="panel p-6">
        <p className="eyebrow">Queue for last places</p>
        <p className="mt-2 font-serif text-2xl md:text-3xl">You are in the registration queue</p>
        <p className="mt-3 text-sm text-ivory/80">
          {access.message ??
            "Only a few Early Bird places remain. Keep this tab visible — the form opens when it is your turn."}
        </p>
        <p className="mt-4 font-serif text-4xl text-gold">{access.position ?? "—"}</p>
        <p className="mt-1 text-sm text-ivory/70">Your place in the queue</p>
        <p className="mt-4 text-xs text-ivory/60">
          Stay on this tab. Background or closed tabs lose their place after about 45 seconds.
        </p>
      </div>
    )
  }

  return (
    <div className="min-w-0 max-w-full">
      {access.mode === "admitted" && access.expiresAt ? (
        <div className="mb-4 break-words border border-cranberry-bright/50 bg-[rgb(210_33_99_/_.14)] px-4 py-3 text-sm text-ivory">
          Your form access is reserved for a few minutes. Keep this tab visible until you reach payment.
        </div>
      ) : null}
      {children({ ...access, sessionKey })}
    </div>
  )
}
