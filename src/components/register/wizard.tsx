"use client"

/* Registration wizard keeps local draft sync and step state; existing effect patterns are intentional. */
/* eslint-disable react-hooks/set-state-in-effect, react-hooks/refs */

import { useEffect, useRef, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  beginCheckout,
  endRegistrationCheckout,
  previewCoupon,
  startRegistrationCheckout,
} from "@/app/actions/public"
import { formatCheckoutCountdown } from "@/domain/registration-access"
import { ClubCombobox } from "@/components/register/club-combobox"
import { prepareUpload } from "@/components/register/prepare-upload"
import { districtBankLines } from "@/content/district-bank"
import { suggestEmail } from "@/domain/experience"
import { formatInrFromPaise } from "@/domain/money"
import type { FieldRequirements, PublicSlab } from "@/domain/public-site"
import { COUNCIL_POSITIONS } from "@/domain/council-positions"
import { DIETARY_PREFERENCES } from "@/domain/dietary"
import { GENDER_OPTIONS } from "@/domain/gender"
import { PARTICIPANT_ROLES, participantRoleLabel } from "@/domain/participant-role"
import { DISTRICT_ZONES } from "@/domain/zones"
import { TSHIRT_SIZES } from "@/domain/tshirt"
import { DEFAULT_EARLY_BIRD_INELIGIBLE_MESSAGE } from "@/domain/eligibility"
import { resolveRegistrationOffer } from "@/domain/registration-offer"
import { fieldRequirementsMet, registrationDetailsSchema, type RegistrationDetails } from "@/domain/schemas"

type Details = RegistrationDetails

export function RegistrationWizard({
  slabs,
  registrationOpen,
  requirements,
  databaseReady,
  serverNow,
  policyVersion,
  paymentReviewNote,
  earlyBirdIneligibleMessage = DEFAULT_EARLY_BIRD_INELIGIBLE_MESSAGE,
  hostCouncilRegistrationOpen = false,
  paymentTestMode = false,
  accessToken = "",
  sessionKey = "",
  accessMode = "open",
  accessExpiresAt = null,
}: {
  slabs: PublicSlab[]
  registrationOpen: boolean
  requirements: FieldRequirements
  databaseReady: boolean
  serverNow: string
  policyVersion: string
  paymentReviewNote: string
  earlyBirdIneligibleMessage?: string
  hostCouncilRegistrationOpen?: boolean
  paymentTestMode?: boolean
  accessToken?: string
  sessionKey?: string
  accessMode?: "open" | "queue" | "queued" | "admitted" | "checkout" | "full" | "closed"
  accessExpiresAt?: string | null
}) {
  const [reached, setReached] = useState(1)
  const [active, setActive] = useState(1)
  const [holdToken, setHoldToken] = useState(accessToken)
  const [checkoutExpiresAt, setCheckoutExpiresAt] = useState<string | null>(
    accessMode === "checkout" ? accessExpiresAt : null,
  )
  const [checkoutClock, setCheckoutClock] = useState("")
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const checkoutStarted = useRef(false)
  const skipScroll = useRef(true)

  useEffect(() => {
    if (accessToken) setHoldToken(accessToken)
  }, [accessToken])

  useEffect(() => {
    if (accessMode === "checkout" && accessExpiresAt) {
      setCheckoutExpiresAt(accessExpiresAt)
      checkoutStarted.current = true
    }
  }, [accessMode, accessExpiresAt])

  useEffect(() => {
    if (active !== 4) {
      if (checkoutStarted.current && sessionKey && holdToken) {
        checkoutStarted.current = false
        void endRegistrationCheckout({ sessionKey, accessToken: holdToken }).then((next) => {
          if (next.accessToken) setHoldToken(next.accessToken)
          setCheckoutExpiresAt(null)
          setCheckoutClock("")
        })
      }
      return
    }
    // Late-window queue only: open registration with no token needs no payment freeze.
    if (!sessionKey || !holdToken || checkoutStarted.current || checkoutBusy) return
    setCheckoutBusy(true)
    void startRegistrationCheckout({ sessionKey, accessToken: holdToken })
      .then((next) => {
        if (next.mode === "checkout" && next.accessToken && next.expiresAt) {
          checkoutStarted.current = true
          setHoldToken(next.accessToken)
          setCheckoutExpiresAt(next.expiresAt)
          return
        }
        if (next.mode === "queued" || next.mode === "closed" || next.mode === "full") {
          window.location.assign("/register")
        }
      })
      .finally(() => setCheckoutBusy(false))
  }, [active, sessionKey, holdToken, checkoutBusy])

  useEffect(() => {
    if (!checkoutExpiresAt || active !== 4) return
    const expiresAt = checkoutExpiresAt
    function tick() {
      const label = formatCheckoutCountdown(expiresAt)
      setCheckoutClock(label)
      if (label === "0:00") {
        checkoutStarted.current = false
        setCheckoutExpiresAt(null)
        window.location.assign("/register")
      }
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [checkoutExpiresAt, active])
  const [slabId, setSlabId] = useState("")
  const [consent, setConsent] = useState({ terms: false, privacy: false, refunds: false, guidelines: false })
  const [message, setMessage] = useState("")
  const [pending, setPending] = useState(false)
  const [manualReference, setManualReference] = useState("")
  const [governmentId, setGovernmentId] = useState<File | null>(null)
  const [photograph, setPhotograph] = useState<File | null>(null)
  const [paymentProof, setPaymentProof] = useState<File | null>(null)
  const [governmentIdNote, setGovernmentIdNote] = useState("")
  const [photographNote, setPhotographNote] = useState("")
  const [paymentProofNote, setPaymentProofNote] = useState("")
  const [couponInput, setCouponInput] = useState("")
  const [couponNote, setCouponNote] = useState("")
  const [couponPending, setCouponPending] = useState(false)
  const [offer, setOffer] = useState<{ code: string; name: string; amountPaise: number; discountPaise: number; slabId: string } | null>(null)
  const [draftNotice, setDraftNotice] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey)
  const submitLock = useRef(false)
  const historySteps = useRef<number[]>([1])
  const leaving = useRef(false)
  const draftHydrated = useRef(false)
  const form = useForm<Details>({
    resolver: zodResolver(registrationDetailsSchema),
    shouldFocusError: true,
    defaultValues: {
      fullName: "",
      email: "",
      confirmEmail: "",
      phone: "",
      participantRole: "",
      rotaryId: "",
      club: "",
      designation: "",
      districtZone: "",
      tshirtSize: "",
      gender: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      dietaryPreference: "",
      accommodationPreference: "",
      councilMember: false,
      councilPosition: "",
    },
  })
  const councilMember = useWatch({ control: form.control, name: "councilMember" })
  const details = useWatch({ control: form.control })
  const emailSuggestion = suggestEmail(details.email ?? "")
  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false
      return
    }
    document.getElementById(`register-step-${active}`)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [active])
  useEffect(() => {
    if (draftHydrated.current) return
    draftHydrated.current = true
    const saved = readDraft()
    if (!draftHasContent(saved)) return
    // Ask before restoring — do not auto-apply (that could overwrite a good draft with an empty form).
    setDraftNotice(true)
  }, [])
  useEffect(() => {
    if (form.formState.isDirty) setDirty(true)
  }, [form.formState.isDirty])
  useEffect(() => {
    // If the continue prompt is up and the user starts typing a new form, drop the prompt.
    if (draftNotice && form.formState.isDirty && draftInputHasContent(details)) {
      setDraftNotice(false)
    }
  }, [draftNotice, form.formState.isDirty, details])
  useEffect(() => {
    if (leaving.current || draftNotice) return
    const values = {
      details,
      consent,
      slabId,
      couponInput,
      manualReference,
      active,
    }
    if (!draftInputHasContent(values.details)) return
    setDirty(true)
    const id = window.setTimeout(() => {
      writeDraft(values)
    }, 300)
    return () => window.clearTimeout(id)
  }, [details, consent, slabId, couponInput, manualReference, active, draftNotice])
  useEffect(() => {
    function flushDraft() {
      if (leaving.current) return
      const values = form.getValues()
      if (!draftInputHasContent(values)) return
      writeDraft({
        details: values,
        consent,
        slabId,
        couponInput,
        manualReference,
        active,
      })
    }
    function warn(event: BeforeUnloadEvent) {
      if (leaving.current) return
      if (!draftInputHasContent(form.getValues())) return
      flushDraft()
      event.preventDefault()
      event.returnValue = ""
    }
    function onHide() {
      if (document.visibilityState === "hidden") flushDraft()
    }
    window.addEventListener("beforeunload", warn)
    window.addEventListener("pagehide", flushDraft)
    document.addEventListener("visibilitychange", onHide)
    return () => {
      window.removeEventListener("beforeunload", warn)
      window.removeEventListener("pagehide", flushDraft)
      document.removeEventListener("visibilitychange", onHide)
    }
  }, [consent, slabId, couponInput, manualReference, active, form])
  useEffect(() => {
    function onPop(event: PopStateEvent) {
      if (leaving.current || historySteps.current.length <= 1) return
      const step = event.state?.registerStep
      const current = historySteps.current.at(-1)
      if (typeof step === "number" && step === current) return
      if (typeof step === "number") {
        const index = historySteps.current.lastIndexOf(step)
        if (index === -1) return
        historySteps.current = historySteps.current.slice(0, index + 1)
        setActive(step)
        return
      }
      historySteps.current = [1]
      setActive(1)
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])
  function pushStep(next: number) {
    setReached((current) => Math.max(current, next))
    setActive(next)
    if (historySteps.current.at(-1) === next) return
    window.history.pushState({ registerStep: next }, "")
    historySteps.current.push(next)
  }
  function openNext(from: number) {
    pushStep(Math.min(from + 1, 4))
  }
  function retreat() {
    if (historySteps.current.length > 1) {
      window.history.back()
      return
    }
    setActive((current) => Math.max(1, current - 1))
  }
  function editStep(to: number) {
    const index = historySteps.current.lastIndexOf(to)
    if (index === -1) {
      setActive(to)
      return
    }
    const delta = historySteps.current.length - 1 - index
    if (delta <= 0) {
      setActive(to)
      return
    }
    window.history.go(-delta)
  }
  function continueFromDetails() {
    if (categoryBlocked) return
    if (selected) setSlabId(selected.id)
    openNext(1)
  }
  const registrationOffer = resolveRegistrationOffer({
    slabs: slabs.map((slab) => ({ ...slab, status: "published" as const })),
    now: new Date(serverNow),
    participantRole: details.participantRole,
    councilMember: Boolean(councilMember),
    club: details.club,
    hostCouncilRegistrationOpen,
  })
  // Keep the target slab even when this person is blocked (e.g. host club while
  // host/council window is closed), so the form does not jump to "opening soon".
  const selected = registrationOffer.slab
  const categoryBlocked = !registrationOffer.ok
  const categoryMessage = registrationOffer.ok
    ? ""
    : registrationOffer.message || earlyBirdIneligibleMessage
  const feeLabel = registrationOffer.label
  const noWindowOpen = !selected && categoryBlocked
  const applied = offer && selected && offer.slabId === selected.id ? offer : null
  const payablePaise = applied?.amountPaise ?? selected?.pricePaise ?? 0

  useEffect(() => {
    if (selected && selected.id !== slabId) setSlabId(selected.id)
  }, [selected, slabId])

  async function applyCoupon() {
    if (!selected || categoryBlocked) return
    setCouponNote("")
    setCouponPending(true)
    let result: Awaited<ReturnType<typeof previewCoupon>>
    try {
      result = await previewCoupon({ code: couponInput, slabId: selected.id, councilMember: false })
    } catch {
      setCouponPending(false)
      setOffer(null)
      setCouponNote("The offer could not be checked. Try the code again.")
      return
    }
    setCouponPending(false)
    if (!result.ok) {
      setOffer(null)
      setCouponNote(result.message)
      return
    }
    setOffer({ ...result.offer, slabId: selected.id })
  }

  function restoreDraft() {
    const saved = readDraft()
    if (!draftHasContent(saved)) {
      setDraftNotice(false)
      return
    }
    if (saved.details) {
      form.reset({
        ...saved.details,
        confirmEmail: saved.details.confirmEmail || saved.details.email || "",
      })
    }
    if (saved.consent) setConsent(saved.consent)
    if (saved.slabId) setSlabId(saved.slabId)
    if (typeof saved.couponInput === "string") setCouponInput(saved.couponInput)
    if (typeof saved.manualReference === "string") setManualReference(saved.manualReference)
    const step = typeof saved.active === "number" ? Math.min(4, Math.max(1, Math.floor(saved.active))) : 1
    skipScroll.current = true
    setActive(step)
    historySteps.current = [step]
    setDirty(true)
    setDraftNotice(false)
  }

  function clearDraftStorage() {
    try { localStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
    try { sessionStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
    try { localStorage.removeItem(LEGACY_DRAFT_KEY) } catch { /* ignore */ }
    try { sessionStorage.removeItem(LEGACY_DRAFT_KEY) } catch { /* ignore */ }
  }

  function finishLocalDraft() {
    clearDraftStorage()
    leaving.current = true
  }

  async function createPending(mode: "manual" = "manual") {
    const body = new FormData()
    body.set("details", JSON.stringify(form.getValues()))
    body.set("slabId", selected?.id ?? "")
    body.set("terms", String(consent.terms))
    body.set("privacy", String(consent.privacy))
    body.set("refunds", String(consent.refunds))
    body.set("guidelines", String(consent.guidelines))
    body.set("mode", mode)
    body.set("manualReference", manualReference)
    body.set("couponCode", applied?.code ?? "")
    body.set("idempotencyKey", idempotencyKey)
    const token = holdToken || accessToken
    if (token) body.set("accessToken", token)
    if (governmentId) body.set("governmentId", governmentId)
    if (photograph) body.set("photograph", photograph)
    if (mode === "manual" && paymentProof) body.set("paymentProof", paymentProof)
    const result = await beginCheckout(body)
    if (!result.ok && /already pending or confirmed/i.test(result.message)) {
      setIdempotencyKey(newIdempotencyKey())
    }
    return result
  }

  function applyRequirementErrors(message: string) {
    if (/emergency contact name/i.test(message)) {
      form.setError("emergencyContactName", { type: "required", message })
      scrollToField("emergencyContactName")
      return
    }
    if (/emergency contact/i.test(message)) {
      form.setError("emergencyContactPhone", { type: "required", message })
      scrollToField("emergencyContactPhone")
      return
    }
    if (/dietary/i.test(message)) {
      form.setError("dietaryPreference", { type: "required", message })
      scrollToField("dietaryPreference")
      return
    }
    if (/accommodation/i.test(message)) {
      form.setError("accommodationPreference", { type: "required", message })
      scrollToField("accommodationPreference")
      return
    }
    setMessage(message)
  }

  async function payManual() {
    if (submitLock.current) return
    setMessage("")
    const parsed = registrationDetailsSchema.safeParse(form.getValues())
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      if (issue?.path[0]) {
        form.setError(String(issue.path[0]) as keyof Details, { type: "validate", message: issue.message })
        scrollToField(String(issue.path[0]))
      } else {
        setMessage(issue?.message ?? "Check the form and try again.")
      }
      editStep(1)
      return
    }
    const requirementError = fieldRequirementsMet(parsed.data, {
      ...requirements,
      accommodation: false,
    })
    if (requirementError) {
      applyRequirementErrors(requirementError)
      editStep(1)
      return
    }
    if (!consent.terms || !consent.privacy || !consent.refunds || !consent.guidelines) {
      setMessage("Accept the conference policies before continuing.")
      editStep(3)
      return
    }
    const governmentNote = documentNote(governmentId)
    const photographMissing = documentNote(photograph)
    const proofNote = documentNote(paymentProof)
    if (governmentNote || photographMissing || proofNote) {
      setGovernmentIdNote(governmentNote ?? "")
      setPhotographNote(photographMissing ?? "")
      setPaymentProofNote(proofNote ?? "")
      if (governmentNote || photographMissing) editStep(1)
      scrollToField(governmentNote ? "government-id" : photographMissing ? "photograph" : "payment-proof")
      return
    }
    submitLock.current = true
    setPending(true)
    try {
      const result = await createPending("manual")
      if (!result.ok) {
        submitLock.current = false
        setPending(false)
        setMessage(result.message)
        if (/check the form|dietary|emergency|zone|club position|rotary id|email/i.test(result.message)) {
          editStep(1)
        }
        return
      }
      finishLocalDraft()
      const params = new URLSearchParams({ notice: "submitted" })
      if (result.data.receipt) params.set("receipt", result.data.receipt)
      if (result.data.reference) params.set("reference", result.data.reference)
      // Full navigation so the confirmation page always receives the receipt and Set-Cookie.
      window.location.assign(`/register/confirmation?${params.toString()}`)
    } catch (error) {
      submitLock.current = false
      setPending(false)
      const raw = error instanceof Error ? error.message : ""
      if (/body exceeded|413|payload too large/i.test(raw)) {
        setMessage("The uploaded files are too large together. Use smaller JPG or PNG photos under about 1.5 MB each, then submit again.")
        return
      }
      if (/failed to fetch|network|timeout|load failed/i.test(raw)) {
        setMessage("The network dropped before submission finished. Check your connection and tap Submit again — your details are still here.")
        return
      }
      setMessage("The registration could not be submitted. Your details are still here — tap Submit again.")
    }
  }

  if (!databaseReady) {
    return (
      <div className="grid gap-4">
        <p className="panel p-8">Registration opens when the conference database is connected. First Slab and DRR Designate fees are shown when they are open. Checkout is not live.</p>
        {!selected ? <p className="font-serif text-2xl md:text-3xl">Registration opening soon</p> : null}
        {selected ? (
          <article className="panel p-5">
            <h2 className="font-serif text-3xl">{selected.name}</h2>
            <p className="mt-2">{feeLabel}</p>
            <p className="mt-3 text-slate">{selected.description}</p>
          </article>
        ) : null}
      </div>
    )
  }
  if (!registrationOpen) {
    return (
      <div>
        <p className="font-serif text-2xl md:text-3xl">Registration opening soon</p>
        <p className="mt-3 text-slate">First Slab and DRR Designate registration will appear here when the organising committee opens them.</p>
      </div>
    )
  }
  if (noWindowOpen) {
    return (
      <div>
        <p className="font-serif text-2xl md:text-3xl">Registration opening soon</p>
        <p className="mt-3 text-slate">{categoryMessage || "No registration window is open yet. First Slab and DRR Designate fees appear when the committee starts registration."}</p>
      </div>
    )
  }
  if (!selected) {
    return (
      <div>
        <p className="font-serif text-2xl md:text-3xl">Registration opening soon</p>
        <p className="mt-3 text-slate">No registration window is open yet. First Slab and DRR Designate fees appear when the committee starts registration.</p>
      </div>
    )
  }

  const consentReady = consent.terms && consent.privacy && consent.refunds && consent.guidelines

  return (
    <div className="grid min-w-0 max-w-full gap-6 pb-[max(7rem,calc(5.5rem+env(safe-area-inset-bottom)))] lg:gap-4 lg:pb-0">
      <div className="min-w-0">
        <div className="flex gap-2" aria-hidden="true">
          {[1, 2, 3, 4].map((step) => (
            <span key={step} className="register-step-dot" data-active={step <= active ? "true" : "false"} />
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">Step {active} of 4</p>
          {active > 1 ? (
            <button type="button" className="min-h-11 shrink-0 px-1 text-sm font-semibold text-ivory underline lg:hidden" onClick={retreat}>
              Back
            </button>
          ) : null}
        </div>
        {active === 1 ? (
          <p className="mt-3 max-w-md text-base leading-relaxed text-ivory/80">
            About 3 minutes. Have your Rotary ID, a government ID photo, a professional photograph, and your club name. You pay only after these details, then upload the screenshot.
          </p>
        ) : null}
      </div>
      {draftNotice ? (
        <div className="register-surface px-4 py-4" role="status">
          <p className="text-sm text-ivory">Continue where you left off?</p>
          <div className="mt-3 flex gap-3">
            <button type="button" className="btn min-h-11 px-4" onClick={restoreDraft}>
              Continue
            </button>
            <button
              type="button"
              className="min-h-11 px-3 text-sm underline"
              onClick={() => {
                clearDraftStorage()
                setDraftNotice(false)
                setDirty(false)
              }}
            >
              Start again
            </button>
          </div>
        </div>
      ) : null}
      {message ? (
        <div role="alert" aria-live="assertive" className="rounded-[0.85rem] border border-cranberry/40 bg-[rgb(210_33_99_/_.12)] px-4 py-3 text-ivory">
          <p>{message}</p>
          {/already pending or confirmed/i.test(message) ? (
            <div className="mt-3 flex flex-wrap gap-3">
              <a href="/register/status" className="min-h-11 underline">Check my registration status</a>
              <a href="/register/confirmation" className="min-h-11 underline">Resume payment</a>
            </div>
          ) : (
            <button type="button" className="mt-3 min-h-11 underline" onClick={() => void payManual()}>Retry</button>
          )}
        </div>
      ) : null}
      <StepSection id={1} title="Details" open={active === 1} summary={oneLine([details.fullName, details.club, details.districtZone])} onEdit={active === 1 ? undefined : () => editStep(1)}>
        {active === 1 ? (
          <form
            className="grid min-w-0 max-w-full gap-6"
            onSubmit={form.handleSubmit((values) => {
              const parsed = registrationDetailsSchema.safeParse(values)
              if (!parsed.success) {
                const issue = parsed.error.issues[0]
                if (issue?.path[0]) scrollToField(String(issue.path[0]))
                return
              }
              const requirementError = fieldRequirementsMet(parsed.data, {
                ...requirements,
                accommodation: false,
              })
              if (requirementError) {
                applyRequirementErrors(requirementError)
                return
              }
              const note = documentNote(governmentId)
              const photoNote = documentNote(photograph)
              if (note || photoNote) {
                setGovernmentIdNote(note ?? "")
                setPhotographNote(photoNote ?? "")
                scrollToField(note ? "government-id" : "photograph")
                return
              }
              setGovernmentIdNote("")
              setPhotographNote("")
              setMessage("")
              continueFromDetails()
            }, (errors) => {
              const name = detailFields.find((field) => errors[field])
              if (name) scrollToField(name)
            })}
            noValidate
          >
            <div className="grid min-w-0 max-w-full gap-5">
            <Input label="Rotary ID" autoComplete="off" inputMode="numeric" error={quietFieldError(form.formState.errors.rotaryId?.message, details.rotaryId)} {...form.register("rotaryId")} />
            <Input label="Full name" autoComplete="name" error={quietFieldError(form.formState.errors.fullName?.message, details.fullName)} {...form.register("fullName")} />
            <Input label="Email" type="email" autoComplete="email" inputMode="email" error={quietFieldError(form.formState.errors.email?.message, details.email)} {...form.register("email")} />
            {emailSuggestion ? (
              <button
                type="button"
                className="min-h-11 text-left text-sm text-cranberry"
                onClick={() => {
                  form.setValue("email", emailSuggestion, { shouldValidate: true, shouldDirty: true })
                  form.setValue("confirmEmail", emailSuggestion, { shouldValidate: true, shouldDirty: true })
                }}
              >
                Did you mean {emailSuggestion}?
              </button>
            ) : null}
            <Input
              label="Confirm email"
              type="email"
              autoComplete="email"
              inputMode="email"
              error={quietFieldError(form.formState.errors.confirmEmail?.message, details.confirmEmail)}
              {...form.register("confirmEmail")}
            />
            <Input label="Mobile" autoComplete="tel" inputMode="tel" error={quietFieldError(form.formState.errors.phone?.message, details.phone)} {...form.register("phone")} />
            <SelectField label="Gender" error={quietFieldError(form.formState.errors.gender?.message, details.gender)} {...form.register("gender")}>
              <option value="">Select</option>
              {GENDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </SelectField>
            <SelectField label="Are you a?" error={quietFieldError(form.formState.errors.participantRole?.message, details.participantRole)} {...form.register("participantRole")}>
              <option value="">Select</option>
              {PARTICIPANT_ROLES.map((role) => (
                <option key={role.value} value={role.value}>{role.label}</option>
              ))}
            </SelectField>
            {details.participantRole === "drr_designate" ? (
              <p className="register-surface px-3 py-3 text-sm text-ivory" role="status">
                DRR Designate registration uses the DRR Designate fee ({feeLabel}).
              </p>
            ) : null}
            <ClubCombobox
              value={details.club ?? ""}
              error={quietFieldError(form.formState.errors.club?.message, details.club)}
              onChange={(club) => form.setValue("club", club, { shouldValidate: true, shouldDirty: true })}
            />
            <label className="flex min-h-12 items-center gap-3 register-surface px-3 text-base">
              <input
                type="checkbox"
                className="shrink-0"
                disabled={details.participantRole === "drr_designate"}
                style={{ width: "1.25rem", height: "1.25rem", minHeight: "1.25rem", accentColor: "#0c1424" }}
                checked={councilMember}
                onChange={(event) => {
                  form.setValue("councilMember", event.target.checked, { shouldValidate: true, shouldDirty: true })
                  if (!event.target.checked) {
                    form.setValue("councilPosition", "", { shouldDirty: true })
                    return
                  }
                  // Clear district-list club so council members pick their club themselves.
                  form.setValue("club", "", { shouldDirty: true, shouldValidate: true })
                }}
              />
              <span>I am a council member</span>
            </label>
            {councilMember ? (
              <>
                <p className="register-surface px-3 py-3 text-sm text-ivory" role="status">
                  {registrationOffer.hostCouncilWindow
                    ? `Council members may use First Slab (${feeLabel}) while the committee window is open.`
                    : categoryMessage}
                </p>
                <SelectField label="Council position" error={quietFieldError(form.formState.errors.councilPosition?.message, details.councilPosition)} {...form.register("councilPosition")}>
                  <option value="">Select your council position</option>
                  {COUNCIL_POSITIONS.map((position) => (
                    <option key={position} value={position}>{position}</option>
                  ))}
                </SelectField>
              </>
            ) : null}
            <Input label="Club position" error={quietFieldError(form.formState.errors.designation?.message, details.designation)} {...form.register("designation")} />
            <fieldset data-field="districtZone" className="grid scroll-mt-28 gap-2 border-0 p-0">
              <legend className="text-sm">Zone</legend>
              <div role="radiogroup" aria-label="Zone" className="grid grid-cols-2 gap-2">
                {DISTRICT_ZONES.map((zone) => (
                  <label key={zone} className="flex min-h-11 items-center gap-3 register-surface px-3 text-base">
                    <input type="radio" value={zone} {...form.register("districtZone")} style={{ width: "1.25rem", height: "1.25rem", minHeight: "1.25rem", accentColor: "#0c1424" }} />
                    {zone}
                  </label>
                ))}
              </div>
              <FieldNote message={quietFieldError(form.formState.errors.districtZone?.message, details.districtZone)} />
            </fieldset>
            <SelectField label="T-shirt size" error={quietFieldError(form.formState.errors.tshirtSize?.message, details.tshirtSize)} {...form.register("tshirtSize")}>
              <option value="">Select a size</option>
              {TSHIRT_SIZES.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </SelectField>
            <Input
              label={`Emergency contact name${requirements.emergencyContact ? "" : " (optional)"}`}
              autoComplete="name"
              error={quietFieldError(form.formState.errors.emergencyContactName?.message, details.emergencyContactName)}
              {...form.register("emergencyContactName")}
            />
            <Input
              label={`Emergency contact number${requirements.emergencyContact ? "" : " (optional)"}`}
              autoComplete="tel"
              inputMode="tel"
              error={quietFieldError(form.formState.errors.emergencyContactPhone?.message, details.emergencyContactPhone)}
              {...form.register("emergencyContactPhone")}
            />
            <SelectField
              label={`Dietary preference${requirements.dietary ? "" : " (optional)"}`}
              error={quietFieldError(form.formState.errors.dietaryPreference?.message, details.dietaryPreference)}
              {...form.register("dietaryPreference")}
            >
              <option value="">Select dietary preference</option>
              {DIETARY_PREFERENCES.map((preference) => (
                <option key={preference} value={preference}>
                  {preference}
                </option>
              ))}
            </SelectField>
          <FileField
            field="government-id"
            label="Government ID"
            hint="A photo or PDF of a government ID. JPG, PNG, WEBP, or PDF, up to 5 MB. Only the organising committee can open it."
            file={governmentId}
            error={governmentIdNote}
            onChange={(file) => {
              setGovernmentId(file)
              setGovernmentIdNote("")
            }}
          />
            <FileField
              field="photograph"
              label="Professional photograph"
              hint="A clear head-and-shoulders photo. JPG, PNG, or WEBP, up to 5 MB. Only the organising committee can open it."
              imagesOnly
              file={photograph}
              error={photographNote}
              onChange={(file) => {
                setPhotograph(file)
                setPhotographNote("")
              }}
            />
            {categoryBlocked ? (
              <p className="register-surface px-3 py-3 text-sm text-ivory" role="status">
                {categoryMessage}
              </p>
            ) : null}
            <button className="register-next btn min-h-12 w-full text-base" disabled={categoryBlocked}>Next</button>
            </div>
          </form>
        ) : null}
      </StepSection>
      {reached >= 2 ? (
        <StepSection
          id={2}
          title="Fee"
          open={active === 2}
          summary={selected ? `${selected.name}: ${formatInrFromPaise(payablePaise)}` : "Registration fee"}
          onEdit={active === 2 ? undefined : () => editStep(2)}
        >
          {active === 2 ? (
            <div className="grid min-w-0 max-w-full gap-4">
              {categoryBlocked ? (
                <p className="register-surface px-3 py-3 text-sm text-ivory" role="status">
                  {categoryMessage}
                </p>
              ) : selected ? (
                <article className="min-w-0 max-w-full register-surface p-4">
                  <p className="text-sm text-slate">Registration fee</p>
                  <p className="mt-1 break-words font-serif text-2xl text-navy">{selected.name}: {formatInrFromPaise(selected.pricePaise)}</p>
                  <p className="mt-2 break-words text-sm text-slate">{selected.description}</p>
                </article>
              ) : (
                <p className="text-sm text-slate">No registration window is open.</p>
              )}
              {!categoryBlocked ? (
                <CouponField
                  value={couponInput}
                  note={couponNote}
                  pending={couponPending}
                  applied={applied}
                  onChange={setCouponInput}
                  onApply={() => void applyCoupon()}
                  onClear={() => { setOffer(null); setCouponInput(""); setCouponNote("") }}
                />
              ) : null}
              {selected && !categoryBlocked ? (
                <PriceBreakdown
                  name={selected.name}
                  pricePaise={selected.pricePaise}
                  discountPaise={applied?.discountPaise ?? 0}
                  payablePaise={payablePaise}
                  council={false}
                />
              ) : null}
              <button
                type="button"
                className="register-next btn min-h-12 w-full max-w-full text-base"
                disabled={!selected || categoryBlocked}
                onClick={() => { setDirty(true); if (selected && !categoryBlocked) openNext(2) }}
              >
                Next
              </button>
            </div>
          ) : null}
        </StepSection>
      ) : null}
      {reached >= 3 && selected && !categoryBlocked ? (
        <StepSection id={3} title="Consent" open={active === 3} summary={consentReady ? "Policies accepted." : "Policies still need to be accepted."} onEdit={active === 3 ? undefined : () => editStep(3)}>
          {active === 3 ? (
            <div className="grid min-w-0 max-w-full gap-4">
              <div className="min-w-0 max-w-full register-surface p-4">
                <p className="break-words">{details.fullName} · {details.email}</p>
                <p className="mt-2 break-words">{participantRoleLabel(details.participantRole ?? "")} · {details.club}</p>
                <PriceBreakdown
                  name={selected.name}
                  pricePaise={selected.pricePaise}
                  discountPaise={applied?.discountPaise ?? 0}
                  payablePaise={payablePaise}
                  council={false}
                />
                <p className="mt-3 text-sm text-slate">Policy version {policyVersion}</p>
              </div>
              <Check label="I accept the Terms and Conditions." checked={consent.terms} onChange={(terms) => { setDirty(true); setConsent({ ...consent, terms }) }} href="/terms" />
              <Check label="I accept the Privacy Policy." checked={consent.privacy} onChange={(privacy) => { setDirty(true); setConsent({ ...consent, privacy }) }} href="/privacy" />
              <Check label="I accept the Refund and Cancellation Policy." checked={consent.refunds} onChange={(refunds) => { setDirty(true); setConsent({ ...consent, refunds }) }} href="/refunds" />
              <Check label="I accept the event guidelines." checked={consent.guidelines} onChange={(guidelines) => { setDirty(true); setConsent({ ...consent, guidelines }) }} href="/guidelines" />
              <button type="button" className="register-next btn min-h-12 w-full text-base" disabled={!consentReady} onClick={() => openNext(3)}>
                Next
              </button>
            </div>
          ) : null}
        </StepSection>
      ) : null}
      {reached >= 4 && selected && !categoryBlocked ? (
        <StepSection
          id={4}
          title="Payment"
          open={active === 4}
          summary={`${formatInrFromPaise(payablePaise)} · bank transfer`}
          onEdit={active === 4 ? undefined : () => editStep(4)}
        >
          {active === 4 ? (
            <div className="grid min-w-0 max-w-full gap-4">
              {paymentTestMode ? (
                <p className="border border-cranberry bg-cranberry px-4 py-3 text-sm font-semibold tracking-[0.12em] text-white uppercase" role="status">
                  Test mode — payments here are not real settlement
                </p>
              ) : null}
              {checkoutExpiresAt ? (
                <div className="border border-cranberry-bright/50 bg-[rgb(210_33_99_/_.10)] px-4 py-3 text-sm text-ivory" role="status">
                  <p className="font-semibold text-ivory">Payment hold: {checkoutClock || formatCheckoutCountdown(checkoutExpiresAt)}</p>
                  <p className="mt-1 text-ivory/75">
                    Your place is frozen while you pay in your banking app. Submit the screenshot before this timer ends, or you will return to the start of registration.
                  </p>
                </div>
              ) : null}
              <p className="text-sm text-slate">Your seat is confirmed once your payment is verified. A message on your screen or in your banking app is not a confirmation on its own.</p>
              {applied ? <p className="text-sm text-slate">{applied.name} applied. {formatInrFromPaise(applied.discountPaise)} is taken off the open fee.</p> : null}
              <CopyRow label="Amount to pay" value={formatInrFromPaise(payablePaise)} />
              <div className="grid min-w-0 max-w-full gap-4 register-surface px-4 py-4">
                <p className="font-semibold text-ivory">Pay by bank transfer</p>
                <ol className="grid gap-2 text-sm text-ivory">
                  <li>1. Transfer {formatInrFromPaise(payablePaise)} to the district account.</li>
                  <li>2. Upload the payment screenshot.</li>
                  <li>3. Wait for finance to confirm it.</li>
                </ol>
                <p className="text-sm text-slate">{paymentReviewNote}</p>
                <dl className="register-surface px-4">
                  {districtBankLines().map((line) => (
                    <div key={line.label} className="grid min-w-0 gap-1 border-b border-line py-3 last:border-b-0">
                      <dt className="text-sm text-slate">{line.label}</dt>
                      <dd className="flex min-w-0 items-start justify-between gap-3 break-words text-navy">
                        <span className="min-w-0 flex-1 break-all">{line.value || "Not published"}</span>
                        {line.value ? <CopyButton value={line.value} /> : null}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="text-sm text-slate">Transfer only to the account shown here. A screenshot does not confirm the registration.</p>
                <FileField
                  field="payment-proof"
                  label="Payment screenshot"
                  hint="A screenshot of the online payment. JPG, PNG, WEBP, or PDF, up to 5 MB."
                  file={paymentProof}
                  error={paymentProofNote}
                  onChange={(file) => {
                    setPaymentProof(file)
                    setPaymentProofNote("")
                  }}
                />
                <label className="grid gap-2 text-sm">
                  UTR or transaction reference, if you have one
                  <input value={manualReference} onChange={(event) => { setDirty(true); setManualReference(event.target.value) }} className="register-field" />
                </label>
                <button type="button" disabled={pending} className="btn min-h-12 w-full text-base" onClick={() => void payManual()}>
                  {pending ? "Submitting…" : "Submit for finance review"}
                </button>
              </div>
            </div>
          ) : null}
        </StepSection>
      ) : null}
    </div>
  )
}

function StepSection({ id, title, open, summary, onEdit, children }: { id: number; title: string; open: boolean; summary: string; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <section
      id={`register-step-${id}`}
      className={`min-w-0 max-w-full scroll-mt-28 overflow-hidden ${open ? "bg-transparent" : "register-surface hidden lg:block"}`}
    >
      <div className={`flex min-w-0 items-start justify-between gap-3 ${open ? "pb-1" : "border-b border-[rgb(198_163_107_/_.18)] px-4 py-3"}`}>
        {onEdit ? (
          <button type="button" className="min-h-11 min-w-0 flex-1 overflow-hidden text-left" onClick={onEdit}>
            <span className="block font-serif text-2xl text-ivory">0{id} {title}</span>
            <span className="mt-1 block truncate text-sm text-ivory/70">{summary}</span>
          </button>
        ) : (
          <h2 className="min-w-0 font-serif text-3xl text-gold lg:text-2xl">{title}</h2>
        )}
        {onEdit ? (
          <button type="button" className="min-h-11 shrink-0 px-3 text-sm underline decoration-gold" onClick={onEdit}>
            Edit
          </button>
        ) : null}
      </div>
      {open ? <div className="min-w-0 max-w-full pt-3 lg:pt-4">{children}</div> : null}
    </section>
  )
}

function CouponField({
  value,
  note,
  pending,
  applied,
  onChange,
  onApply,
  onClear,
}: {
  value: string
  note: string
  pending: boolean
  applied: { name: string; amountPaise: number; discountPaise: number } | null
  onChange: (value: string) => void
  onApply: () => void
  onClear: () => void
}) {
  return (
    <div className="grid min-w-0 max-w-full gap-3 register-surface p-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ivory">Coupon code</p>
        <p className="mt-1 text-sm text-ivory/70">Optional. Leave this blank unless you have an offer code.</p>
      </div>
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Coupon code"
          className="register-field min-h-12 min-w-0 w-full"
        />
        <button type="button" className="btn-ghost inline-flex min-h-12 shrink-0 items-center justify-center px-5 font-semibold" disabled={pending} onClick={onApply}>
          {pending ? "Checking…" : "Apply"}
        </button>
      </div>
      {applied ? (
        <p className="text-sm text-ivory">
          Coupon applied, you save {formatInrFromPaise(applied.discountPaise)}. Transfer {formatInrFromPaise(applied.amountPaise)}.
          <button type="button" className="ml-3 underline decoration-gold underline-offset-4" onClick={onClear}>Remove</button>
        </p>
      ) : null}
      {note ? <p className="text-xs tracking-wide text-gold-deep">{note}</p> : null}
    </div>
  )
}

function oneLine(parts: Array<string | undefined>) {
  return parts.filter(Boolean).join(" · ")
}

const DRAFT_KEY = "sovereign-summit-registration-draft-v3"
const LEGACY_DRAFT_KEY = "sovereign-summit-registration-draft-v2"

type DraftPayload = {
  version?: number
  details?: Details
  consent?: { terms: boolean; privacy: boolean; refunds: boolean; guidelines: boolean }
  slabId?: string
  couponInput?: string
  manualReference?: string
  active?: number
}

function draftInputHasContent(details: Partial<Details> | undefined | null): boolean {
  if (!details) return false
  return Boolean(
    details.fullName?.trim()
      || details.email?.trim()
      || details.rotaryId?.trim()
      || details.phone?.trim()
      || details.club?.trim(),
  )
}

function draftHasContent(saved: DraftPayload | null): saved is DraftPayload {
  return draftInputHasContent(saved?.details)
}

function readDraft(): DraftPayload | null {
  try {
    const candidates = [
      localStorage.getItem(DRAFT_KEY),
      sessionStorage.getItem(DRAFT_KEY),
      localStorage.getItem(LEGACY_DRAFT_KEY),
      sessionStorage.getItem(LEGACY_DRAFT_KEY),
    ]
    for (const raw of candidates) {
      if (!raw) continue
      const saved = JSON.parse(raw) as DraftPayload
      if (saved.version === 3 || saved.version === 2 || saved.version === 1) {
        if (draftHasContent(saved)) return saved
      }
    }
  } catch {
    /* Keep the empty form. */
  }
  return null
}

function writeDraft(input: {
  details: Partial<Details>
  consent: { terms: boolean; privacy: boolean; refunds: boolean; guidelines: boolean }
  slabId: string
  couponInput: string
  manualReference: string
  active: number
}) {
  if (!draftInputHasContent(input.details)) return
  try {
    const safeDetails = {
      fullName: input.details.fullName ?? "",
      email: input.details.email ?? "",
      confirmEmail: input.details.confirmEmail ?? "",
      phone: input.details.phone ?? "",
      participantRole: input.details.participantRole ?? "",
      rotaryId: input.details.rotaryId ?? "",
      club: input.details.club ?? "",
      designation: input.details.designation ?? "",
      districtZone: input.details.districtZone ?? "",
      tshirtSize: input.details.tshirtSize ?? "",
      gender: input.details.gender ?? "",
      emergencyContactName: input.details.emergencyContactName ?? "",
      emergencyContactPhone: input.details.emergencyContactPhone ?? "",
      dietaryPreference: input.details.dietaryPreference ?? "",
      accommodationPreference: input.details.accommodationPreference ?? "",
      councilMember: input.details.councilMember === true,
      councilPosition: input.details.councilPosition ?? "",
    }
    const payload = JSON.stringify({
      version: 3,
      details: safeDetails,
      consent: input.consent,
      slabId: input.slabId,
      couponInput: input.couponInput,
      manualReference: input.manualReference,
      active: input.active,
      savedAt: Date.now(),
    })
    localStorage.setItem(DRAFT_KEY, payload)
    sessionStorage.setItem(DRAFT_KEY, payload)
  } catch {
    /* The browser blocked storage. */
  }
}

function newIdempotencyKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return `reg-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
}

function PriceBreakdown({ name, pricePaise, discountPaise, payablePaise, council }: { name: string; pricePaise: number; discountPaise: number; payablePaise: number; council: boolean }) {
  return (
    <div className="grid min-w-0 max-w-full gap-2 register-surface p-4 text-sm">
      {council ? <p className="text-slate">Council registration uses the First Slab fee, shown here as the amount to transfer.</p> : null}
      <dl className="grid min-w-0 gap-2">
      <div className="flex min-w-0 justify-between gap-4"><dt className="shrink-0">Slab</dt><dd className="min-w-0 break-words text-right">{name}</dd></div>
      <div className="flex min-w-0 justify-between gap-4"><dt className="shrink-0">Fee</dt><dd className="min-w-0 text-right">{formatInrFromPaise(pricePaise)}</dd></div>
      <div className="flex min-w-0 justify-between gap-4"><dt className="shrink-0">Discount</dt><dd className="min-w-0 text-right">{discountPaise > 0 ? formatInrFromPaise(discountPaise) : "None"}</dd></div>
      <div className="flex min-w-0 justify-between gap-4 font-semibold"><dt className="shrink-0">Amount to transfer</dt><dd className="min-w-0 text-right">{formatInrFromPaise(payablePaise)}</dd></div>
      </dl>
    </div>
  )
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="min-h-11 px-2 text-sm underline"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1500)
        }).catch(() => setCopied(false))
      }}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  )
}

function CopyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="register-surface flex min-w-0 items-start justify-between gap-3 px-4 py-3">
      <p className="min-w-0 flex-1 overflow-hidden">
        <span className="text-sm text-ivory/70">{label}</span>
        <span className="mt-1 block break-words font-semibold text-ivory">{value}</span>
      </p>
      <CopyButton value={value} />
    </div>
  )
}

function SelectField({ label, error, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string }) {
  return (
    <label data-field={props.name} className="grid scroll-mt-28 gap-2 text-sm text-ivory/90">
      {label}
      <select {...props} aria-invalid={error ? true : undefined} className={`register-field disabled:cursor-not-allowed disabled:opacity-60 ${error ? "border-gold-deep" : ""}`}>
        {children}
      </select>
      <FieldNote message={error} />
    </label>
  )
}

function Input({ label, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <label data-field={props.name} className="grid scroll-mt-28 gap-2 text-sm text-ivory/90">
      {label}
      <input {...props} aria-invalid={error ? true : undefined} className={`register-field disabled:cursor-not-allowed disabled:opacity-60 ${error ? "border-gold-deep" : ""}`} />
      <FieldNote message={error} />
    </label>
  )
}

function FileField({ field, label, hint, file, error, imagesOnly = false, disabled = false, onChange }: { field: string; label: string; hint: string; file: File | null; error?: string; imagesOnly?: boolean; disabled?: boolean; onChange: (file: File | null) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [localError, setLocalError] = useState("")
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return (
    <div data-field={field} className="grid scroll-mt-28 gap-2 text-sm">
      <label htmlFor={field} className="text-sm text-ivory/90">{label}</label>
      <input
        ref={inputRef}
        id={field}
        type="file"
        accept={imagesOnly ? "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" : "image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"}
        aria-invalid={error || localError ? true : undefined}
        disabled={disabled}
        className={`register-field min-w-0 max-w-full file:mr-3 file:rounded-md file:border-0 file:bg-cranberry file:px-3 file:py-2 file:text-sm file:text-white disabled:cursor-not-allowed disabled:opacity-60 ${error || localError ? "border-gold-deep" : ""}`}
        onChange={(event) => {
          const next = event.target.files?.[0] ?? null
          if (!next) {
            onChange(null)
            setProgress(null)
            return
          }
          if (imagesOnly && (next.type === "application/pdf" || next.name.toLowerCase().endsWith(".pdf"))) {
            onChange(null)
            setLocalError("Upload a JPG, PNG, or WEBP photograph.")
            if (inputRef.current) inputRef.current.value = ""
            return
          }
          setLocalError("")
          void prepareUpload(next, setProgress).then((prepared) => onChange(prepared)).catch((reason: unknown) => {
            onChange(null)
            setProgress(null)
            setLocalError(reason instanceof Error ? reason.message : "Use a file under 5 MB.")
            if (inputRef.current) inputRef.current.value = ""
          })
        }}
      />
      {progress !== null && progress < 100 ? (
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-2 bg-line">
          <div className="h-2 bg-cranberry" style={{ width: `${progress}%` }} />
        </div>
      ) : null}
      {preview ? <img src={preview} alt="" className="max-h-40 w-auto border border-line" /> : null}
      <FieldNote message={localError || error} />
      <span className="text-slate">{hint}{imagesOnly ? " Use your camera or photo library. Images are reduced toward 1.5 MB." : " Use your camera or photo library. Images are reduced toward 1.5 MB. PDF is allowed up to 5 MB."}</span>
      {file ? (
        <button type="button" className="min-h-11 max-w-full truncate text-left underline" onClick={() => { onChange(null); setProgress(null); if (inputRef.current) inputRef.current.value = "" }}>
          Remove {file.name}
        </button>
      ) : null}
    </div>
  )
}

function FieldNote({ message }: { message?: string }) {
  if (!message) return null
  return <span className="text-xs tracking-wide text-gold-deep" role="alert">{message}</span>
}

const detailFields = [
  "rotaryId",
  "fullName",
  "email",
  "confirmEmail",
  "phone",
  "participantRole",
  "club",
  "councilPosition",
  "designation",
  "districtZone",
  "tshirtSize",
  "gender",
  "emergencyContactName",
  "emergencyContactPhone",
  "dietaryPreference",
  "accommodationPreference",
] as const

function quietFieldError(message: string | undefined, value: string | undefined) {
  if (!message) return undefined
  if (!value?.trim()) return "Required"
  return message
}

function scrollToField(name: string) {
  window.setTimeout(() => {
    const field = document.querySelector<HTMLElement>(`[data-field="${name}"]`)
    field?.scrollIntoView({ behavior: "smooth", block: "center" })
    field?.querySelector<HTMLElement>("input, select, textarea")?.focus({ preventScroll: true })
  }, 40)
}

function documentNote(file: File | null) {
  if (!file || file.size === 0) return "Required"
  if (file.size > 5 * 1024 * 1024) return "Use a file under 5 MB."
  return null
}

function Check({ label, checked, onChange, href }: { label: string; checked: boolean; onChange: (value: boolean) => void; href: string }) {
  return (
    <label className="flex min-h-12 min-w-0 max-w-full items-start gap-3 register-surface px-3 py-3 text-base">
      <input type="checkbox" className="mt-0.5 shrink-0" style={{ width: "1.25rem", height: "1.25rem", minHeight: "1.25rem", accentColor: "#0c1424" }} checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="min-w-0 flex-1 break-words">{label} <a className="underline decoration-gold" href={href} target="_blank" rel="noopener noreferrer">Read</a></span>
    </label>
  )
}
