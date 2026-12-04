"use client"

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react"
import { subscribeEarlyBirdAlert, type ActionState } from "@/app/actions/public"
import { ClubPickerSheet } from "@/components/public/club-picker-sheet"
import { earlyBirdAlertSchema } from "@/domain/schemas"

const initial: ActionState = { ok: false, message: "" }
const STORAGE_KEY = "sovereign-early-bird-draft"

type Draft = {
  fullName: string
  email: string
  phone: string
  club: string
}

const emptyDraft: Draft = { fullName: "", email: "", phone: "", club: "" }

function readDraft(): Draft {
  if (typeof window === "undefined") return emptyDraft
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyDraft
    return { ...emptyDraft, ...JSON.parse(raw) }
  } catch {
    return emptyDraft
  }
}

export function EarlyBirdAlertForm() {
  const [state, action, pending] = useActionState(subscribeEarlyBirdAlert, initial)
  const [draft, setDraft] = useState<Draft>(readDraft)
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({})
  const [clearedFor, setClearedFor] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  if (state.ok && state.message !== clearedFor) {
    setClearedFor(state.message)
    setDraft(emptyDraft)
    setErrors({})
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
    } catch {
      /* ignore */
    }
  }, [draft])

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function validateField(key: keyof Draft) {
    const parsed = earlyBirdAlertSchema.safeParse({
      ...draft,
      phone: draft.phone,
      companyWebsite: "",
    })
    if (parsed.success) {
      setErrors((current) => ({ ...current, [key]: undefined }))
      return
    }
    const issue = parsed.error.issues.find((item) => item.path[0] === key)
    setErrors((current) => ({ ...current, [key]: issue?.message }))
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const payload = {
      fullName: draft.fullName,
      email: draft.email,
      phone: draft.phone,
      club: draft.club,
      companyWebsite: "",
    }
    const parsed = earlyBirdAlertSchema.safeParse(payload)
    if (!parsed.success) {
      event.preventDefault()
      const next: Partial<Record<keyof Draft, string>> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === "string" && !(key in next)) next[key as keyof Draft] = issue.message
      }
      setErrors(next)
      const first = formRef.current?.querySelector("[data-invalid='true']") as HTMLElement | null
      first?.scrollIntoView({ behavior: "smooth", block: "center" })
      first?.focus()
    }
  }

  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} className="grid gap-4" noValidate>
      {state.message ? (
        <p
          role="status"
          className={`border px-4 py-3 text-sm ${
            state.ok
              ? "border-gold bg-[rgb(198_163_107_/_.12)] text-ivory"
              : "border-cranberry-bright/50 bg-[rgb(210_33_99_/_.12)] text-ivory"
          }`}
        >
          {state.message}
        </p>
      ) : null}

      <label className="grid gap-2 text-sm font-medium text-ivory" data-invalid={errors.fullName ? "true" : undefined}>
        Name
        <input
          name="fullName"
          required
          autoComplete="name"
          value={draft.fullName}
          onChange={(event) => update("fullName", event.target.value)}
          onBlur={() => validateField("fullName")}
          className="min-h-12 border border-[rgb(198_163_107_/_.35)] bg-navy px-3 text-base text-ivory"
        />
        {errors.fullName ? <span className="text-sm text-cranberry-bright">{errors.fullName}</span> : null}
      </label>

      <label className="grid gap-2 text-sm font-medium text-ivory" data-invalid={errors.email ? "true" : undefined}>
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          value={draft.email}
          onChange={(event) => update("email", event.target.value)}
          onBlur={() => validateField("email")}
          className="min-h-12 border border-[rgb(198_163_107_/_.35)] bg-navy px-3 text-base text-ivory"
        />
        {errors.email ? <span className="text-sm text-cranberry-bright">{errors.email}</span> : null}
      </label>

      <label className="grid gap-2 text-sm font-medium text-ivory" data-invalid={errors.phone ? "true" : undefined}>
        WhatsApp number <span className="font-normal text-ivory/70">(optional)</span>
        <span className="flex min-h-12 overflow-hidden border border-[rgb(198_163_107_/_.35)] bg-navy">
          <span className="inline-flex items-center border-r border-[rgb(198_163_107_/_.35)] px-3 text-sm text-ivory/80">+91</span>
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="numeric"
            value={draft.phone}
            onChange={(event) => update("phone", event.target.value.replace(/\D/g, "").slice(0, 10))}
            onBlur={() => validateField("phone")}
            placeholder="9876543210"
            className="min-h-12 min-w-0 flex-1 bg-transparent px-3 text-base text-ivory outline-none"
          />
        </span>
        {errors.phone ? <span className="text-sm text-cranberry-bright">{errors.phone}</span> : null}
      </label>

      <div className="grid gap-2 text-sm font-medium text-ivory" data-invalid={errors.club ? "true" : undefined}>
        <span>Club</span>
        <ClubPickerSheet
          value={draft.club}
          onChange={(club) => {
            update("club", club)
            setErrors((current) => ({ ...current, club: undefined }))
          }}
          error={errors.club}
        />
      </div>

      <label className="absolute -left-[9999px]" aria-hidden="true">
        Website
        <input name="companyWebsite" tabIndex={-1} autoComplete="off" />
      </label>

      <button type="submit" disabled={pending} className="btn flex min-h-12 w-full items-center justify-center text-base disabled:cursor-not-allowed">
        {pending ? "Saving…" : "Get early-bird alert"}
      </button>
    </form>
  )
}

export function EarlyBirdAlertSection() {
  return (
    <section id="early-bird-alert" className="gateway-pad scroll-mt-24 py-8 sm:py-12">
      <div className="mx-auto max-w-[34rem] border border-[rgb(198_163_107_/_.28)] bg-panel p-4 sm:p-6">
        <p className="eyebrow">Early Bird</p>
        <h2 className="section-title mt-2 text-ivory">Be first in line for Early Bird</h2>
        <div className="section-rule" aria-hidden="true" />
        <p className="mt-3 text-sm text-ivory/80 sm:text-base">
          Leave your details and we will write when Early Bird registration opens for The SOVEREIGN Summit.
        </p>
        <div className="mt-5">
          <EarlyBirdAlertForm />
        </div>
      </div>
    </section>
  )
}
