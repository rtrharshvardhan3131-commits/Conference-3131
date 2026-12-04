"use client"

import { useActionState, useMemo, useState } from "react"
import { subscribeEarlyBirdAlert, type ActionState } from "@/app/actions/public"
import { ROTARACT_CLUBS } from "@/domain/clubs"

const initial: ActionState = { ok: false, message: "" }

export function EarlyBirdAlertForm({ compact = false }: { compact?: boolean }) {
  const [state, action, pending] = useActionState(subscribeEarlyBirdAlert, initial)
  const [clubQuery, setClubQuery] = useState("")
  const clubs = useMemo(() => {
    const q = clubQuery.trim().toLowerCase()
    const list = [...ROTARACT_CLUBS]
    if (!q) return list.slice(0, 12)
    return list.filter((club) => club.toLowerCase().includes(q)).slice(0, 12)
  }, [clubQuery])

  return (
    <form action={action} className={`grid gap-4 ${compact ? "" : "md:grid-cols-2"}`} noValidate>
      {state.message ? (
        <p
          role="status"
          className={`md:col-span-2 border px-4 py-3 text-sm ${
            state.ok
              ? "border-gold bg-[rgb(198_163_107_/_.12)] text-ivory"
              : "border-cranberry-bright/50 bg-[rgb(210_33_99_/_.12)] text-ivory"
          }`}
        >
          {state.message}
        </p>
      ) : null}

      <label className="grid gap-2 text-sm font-medium text-ivory">
        Name
        <input
          name="fullName"
          required
          autoComplete="name"
          className="min-h-11 border border-[rgb(198_163_107_/_.35)] bg-navy px-3 text-base text-ivory"
        />
      </label>

      <label className="grid gap-2 text-sm font-medium text-ivory">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          className="min-h-11 border border-[rgb(198_163_107_/_.35)] bg-navy px-3 text-base text-ivory"
        />
      </label>

      <label className="grid gap-2 text-sm font-medium text-ivory">
        WhatsApp number <span className="font-normal text-ivory/65">(optional)</span>
        <input
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="10-digit Indian mobile"
          className="min-h-11 border border-[rgb(198_163_107_/_.35)] bg-navy px-3 text-base text-ivory"
        />
      </label>

      <label className="grid gap-2 text-sm font-medium text-ivory">
        Club
        <input
          name="club"
          list="district-3131-clubs"
          required
          value={clubQuery}
          onChange={(event) => setClubQuery(event.target.value)}
          placeholder="Search your Rotaract club"
          className="min-h-11 border border-[rgb(198_163_107_/_.35)] bg-navy px-3 text-base text-ivory"
        />
        <datalist id="district-3131-clubs">
          {clubs.map((club) => (
            <option key={club} value={club} />
          ))}
          <option value="Other" />
        </datalist>
      </label>

      <label className="absolute -left-[9999px]" aria-hidden="true">
        Website
        <input name="companyWebsite" tabIndex={-1} autoComplete="off" />
      </label>

      <div className={compact ? "" : "md:col-span-2"}>
        <button type="submit" disabled={pending} className="btn min-h-11 disabled:cursor-not-allowed">
          {pending ? "Saving…" : "Get early-bird alert"}
        </button>
      </div>
    </form>
  )
}

export function EarlyBirdAlertSection() {
  return (
    <section id="early-bird-alert" className="gateway-pad scroll-mt-24 py-11 md:py-14">
      <div className="border border-[rgb(198_163_107_/_.28)] bg-panel p-5 md:p-8">
        <p className="eyebrow">Early Bird</p>
        <h2 className="section-title mt-2 text-ivory">Be first in line for Early Bird</h2>
        <div className="section-rule" aria-hidden="true" />
        <p className="mt-3 max-w-2xl text-sm text-ivory/80">
          Leave your details and we will write when Early Bird registration opens for The SOVEREIGN Summit.
        </p>
        <div className="mt-6">
          <EarlyBirdAlertForm />
        </div>
      </div>
    </section>
  )
}
