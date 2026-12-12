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

    async function poll() {
      try {
        const next = await requestRegistrationAccess({ sessionKey })
        if (cancelled) return
        setAccess((previous) => {
          // Keep a working open/admitted gate if a poll returns a transient closed error.
          if (
            previous &&
            (previous.mode === "open" || previous.mode === "admitted") &&
            next.mode === "closed" &&
            /could not be checked|refresh the page/i.test(next.message ?? "")
          ) {
            return previous
          }
          return next
        })
        const delay =
          next.mode === "queued" ? 2500 : next.mode === "admitted" ? 20000 : next.mode === "open" ? 30000 : 8000
        timer = setTimeout(poll, delay)
      } catch {
        if (cancelled) return
        timer = setTimeout(poll, 5000)
      }
    }

    void poll()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [sessionKey])

  if (!sessionKey || !access) {
    return (
      <div className="panel p-6">
        <p className="font-serif text-2xl">Checking Early Bird places…</p>
        <p className="mt-2 text-sm text-ivory/80">Confirming how many of the 25 places are still open.</p>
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
            "Only a few Early Bird places remain. Stay on this page — the form opens when it is your turn so seats are not taken while you are still filling it in."}
        </p>
        <p className="mt-4 font-serif text-4xl text-gold">{access.position ?? "—"}</p>
        <p className="mt-1 text-sm text-ivory/70">Your place in the queue</p>
        <p className="mt-4 text-xs text-ivory/60">This page refreshes automatically. Do not open registration in another tab.</p>
      </div>
    )
  }

  return (
    <>
      {access.mode === "admitted" && access.expiresAt ? (
        <div className="mb-4 border border-cranberry-bright/50 bg-[rgb(210_33_99_/_.14)] px-4 py-3 text-sm text-ivory">
          Your form access is reserved for a short time. Complete registration before it expires.
        </div>
      ) : null}
      {children({ ...access, sessionKey })}
    </>
  )
}
