"use client"

/* Registration wizard keeps local draft sync and step state; existing effect patterns are intentional. */
/* eslint-disable react-hooks/set-state-in-effect, react-hooks/refs */

import { useEffect, useRef, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  beginCheckout,
  endRegistrationCheckout,
  lookupDistrictMember,
  previewCoupon,
  startRegistrationCheckout,
} from "@/app/actions/public"
import { formatCheckoutCountdown } from "@/domain/registration-access"
import { Toast } from "@/components/ui/toast"
import { ClubCombobox } from "@/components/register/club-combobox"
import { prepareUpload } from "@/components/register/prepare-upload"
import { districtBankLines } from "@/content/district-bank"
import { suggestEmail } from "@/domain/experience"
import { formatInrFromPaise } from "@/domain/money"
import type { FieldRequirements, PublicSlab } from "@/domain/public-site"
import { COUNCIL_POSITIONS } from "@/domain/council-positions"
import { DIETARY_PREFERENCES } from "@/domain/dietary"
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
  const [memberNotice, setMemberNotice] = useState("")
  const [memberToast, setMemberToast] = useState("")
  const [memberLookup, setMemberLookup] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey)
  const submitLock = useRef(false)
  const historySteps = useRef<number[]>([1])
  const leaving = useRef(false)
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
  const lookupSerial = useRef(0)
  useEffect(() => {
    const id = (details.rotaryId ?? "").trim()
    if (id.length < 6) {
      setMemberNotice("")
      setMemberToast("")
      setMemberLookup(false)
      return
    }
    setMemberNotice("Make sure your Rotary ID is correct.")
    setMemberLookup(true)
    const serial = lookupSerial.current + 1
    lookupSerial.current = serial
    const timer = window.setTimeout(() => {
      void lookupDistrictMember(id).then((result) => {
        if (lookupSerial.current !== serial) return
        setMemberLookup(false)
        if (result.status === "one") {
          form.setValue("fullName", result.fullName, { shouldDirty: true, shouldValidate: true })
          form.setValue("participantRole", result.participantRole, { shouldDirty: true, shouldValidate: true })
          // Council members choose club manually — do not autofill from the district list.
          if (result.club && !form.getValues("councilMember")) {
            form.setValue("club", result.club, { shouldDirty: true, shouldValidate: true })
          }
          if (result.zone) form.setValue("districtZone", result.zone, { shouldDirty: true, shouldValidate: true })
          setMemberToast("")
          return
        }
        if (result.status === "none") {
          setMemberToast("You are not added on the district website. Please fill in all the information.")
          return
        }
        if (result.status === "many") {
          setMemberToast("This Rotary ID matches more than one member. Check that it is yours, then fill in your details.")
        }
      }).catch(() => {
        if (lookupSerial.current !== serial) return
        setMemberLookup(false)
        setMemberToast("The district list could not be checked. You can still fill in your details.")
      })
    }, 600)
    return () => window.clearTimeout(timer)
  }, [details.rotaryId, form])
  const emailSuggestion = suggestEmail(details.email ?? "")
  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false
      return
    }
    document.getElementById(`register-step-${active}`)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [active])
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const saved = JSON.parse(raw) as { version?: number }
      if (saved.version === 2 || saved.version === 1) setDraftNotice(true)
    } catch {
      try { sessionStorage.removeItem(DRAFT_KEY) } catch { /* The browser blocked storage. */ }
    }
  }, [])
  useEffect(() => {
    if (!dirty) return
    const id = window.setTimeout(() => {
      try {
        const safeDetails = {
          fullName: details.fullName,
          email: details.email,
          confirmEmail: details.confirmEmail,
          phone: details.phone,
          participantRole: details.participantRole,
          rotaryId: details.rotaryId,
          club: details.club,
          designation: details.designation,
          districtZone: details.districtZone,
          tshirtSize: details.tshirtSize,
          emergencyContactName: details.emergencyContactName,
          emergencyContactPhone: details.emergencyContactPhone,
          dietaryPreference: details.dietaryPreference,
          accommodationPreference: details.accommodationPreference,
          councilMember: details.councilMember,
          councilPosition: details.councilPosition,
        }
        sessionStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ version: 2, details: safeDetails, consent, slabId, couponInput, manualReference }),
        )
      } catch { /* The browser blocked storage. */ }
    }, 2500)
    return () => window.clearTimeout(id)
  }, [dirty, details, consent, slabId, couponInput, manualReference])
  useEffect(() => {
    if (form.formState.isDirty) setDirty(true)
  }, [form.formState.isDirty])
  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (!dirty || leaving.current) return
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])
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
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const saved = JSON.parse(raw) as { details?: Details; consent?: typeof consent; slabId?: string; couponInput?: string; manualReference?: string }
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
      setDirty(true)
    } catch { /* Keep the empty form. */ }
    setDraftNotice(false)
  }

  function finishLocalDraft() {
    try { sessionStorage.removeItem(DRAFT_KEY) } catch { /* The draft can stay if storage is blocked. */ }
    leaving.current = true
  }

  async function createPending(mode: "manual" | "easebuzz") {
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
      const receipt = result.data.receipt
      const confirmationPath = receipt
        ? `/register/confirmation?receipt=${encodeURIComponent(receipt)}`
        : "/register/confirmation"
      // Full navigation so the confirmation page always receives the receipt and Set-Cookie.
      window.location.assign(confirmationPath)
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
        <p className="panel p-8">Registration opens when the conference database is connected. Opening and DRR Designate fees are shown when they are open. Checkout is not live.</p>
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
        <p className="mt-3 text-slate">Opening and DRR Designate registration will appear here when the organising committee opens them.</p>
      </div>
    )
  }
  if (noWindowOpen) {
    return (
      <div>
        <p className="font-serif text-2xl md:text-3xl">Registration opening soon</p>
        <p className="mt-3 text-slate">{categoryMessage || "No registration window is open yet. Opening and DRR Designate fees appear when the committee starts registration."}</p>
      </div>
    )
  }
  if (!selected) {
    return (
      <div>
        <p className="font-serif text-2xl md:text-3xl">Registration opening soon</p>
        <p className="mt-3 text-slate">No registration window is open yet. Opening and DRR Designate fees appear when the committee starts registration.</p>
      </div>
    )
  }

  const consentReady = consent.terms && consent.privacy && consent.refunds && consent.guidelines

  return (
    <div className="grid min-w-0 max-w-full gap-6 pb-[max(7rem,calc(5.5rem+env(safe-area-inset-bottom)))] lg:gap-4 lg:pb-0">
      <div className="min-w-0">
        <div className="flex gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4].map((step) => (
            <span key={step} className={`h-1 min-w-0 flex-1 ${step <= active ? "bg-cranberry" : "bg-line"}`} />
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold tracking-[0.22em] text-cranberry uppercase">Step {active} of 4</p>
          {active > 1 ? (
            <button type="button" className="min-h-11 shrink-0 px-1 text-sm font-semibold text-ivory underline lg:hidden" onClick={retreat}>
              Back
            </button>
          ) : null}
        </div>
        {active === 1 ? (
          <p className="mt-2 max-w-md text-base leading-relaxed text-ink">
            About 3 minutes. Have your Rotary ID, a government ID photo, a professional photograph, and your club name. You pay only after these details, then upload the screenshot.
          </p>
        ) : null}
      </div>
      {draftNotice ? (
        <div className="border border-line bg-ivory px-4 py-4" role="status">
          <p className="text-sm text-ink">Continue where you left off.</p>
          <div className="mt-3 flex gap-3">
            <button type="button" className="btn min-h-11 px-4" onClick={restoreDraft}>Continue</button>
            <button type="button" className="min-h-11 px-3 text-sm underline" onClick={() => { setDraftNotice(false); try { sessionStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ } }}>Start again</button>
          </div>
        </div>
      ) : null}
      {message ? (
        <div role="alert" aria-live="assertive" className="border border-red-800/30 bg-red-50 px-4 py-3 text-red-900">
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
              if (memberLookup) return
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
            <div className="grid gap-2">
              <Input label="Rotary ID" autoComplete="off" inputMode="numeric" error={quietFieldError(form.formState.errors.rotaryId?.message, details.rotaryId)} {...form.register("rotaryId")} />
              {memberLookup ? (
                <p className="flex items-center gap-3 border border-line bg-ivory px-3 py-3 text-sm leading-relaxed text-ink" role="status" aria-live="polite">
                  <span className="inline-block size-5 shrink-0 animate-spin rounded-full border-2 border-line border-t-cranberry" aria-hidden="true" />
                  Looking up this Rotary ID. Make sure it is correct.
                </p>
              ) : memberNotice ? (
                <p className="text-sm text-ink" role="status">{memberNotice}</p>
              ) : null}
            </div>
            <fieldset disabled={memberLookup} aria-busy={memberLookup || undefined} className="grid min-w-0 max-w-full gap-5 border-0 p-0">
            <Input label="Full name" autoComplete="name" disabled={memberLookup} error={quietFieldError(form.formState.errors.fullName?.message, details.fullName)} {...form.register("fullName")} />
            <Input label="Email" type="email" autoComplete="email" inputMode="email" disabled={memberLookup} error={quietFieldError(form.formState.errors.email?.message, details.email)} {...form.register("email")} />
            {emailSuggestion ? (
              <button
                type="button"
                className="min-h-11 text-left text-sm text-cranberry"
                disabled={memberLookup}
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
              disabled={memberLookup}
              error={quietFieldError(form.formState.errors.confirmEmail?.message, details.confirmEmail)}
              {...form.register("confirmEmail")}
            />
            <Input label="Mobile" autoComplete="tel" inputMode="tel" disabled={memberLookup} error={quietFieldError(form.formState.errors.phone?.message, details.phone)} {...form.register("phone")} />
            <SelectField label="Are you a?" disabled={memberLookup} error={quietFieldError(form.formState.errors.participantRole?.message, details.participantRole)} {...form.register("participantRole")}>
              <option value="">Select</option>
              {PARTICIPANT_ROLES.map((role) => (
                <option key={role.value} value={role.value}>{role.label}</option>
              ))}
            </SelectField>
            {details.participantRole === "drr_designate" ? (
              <p className="border border-line bg-ivory px-3 py-3 text-sm text-ink" role="status">
                DRR Designate registration uses the DRR Designate fee ({feeLabel}).
              </p>
            ) : null}
            <ClubCombobox
              value={details.club ?? ""}
              disabled={memberLookup}
              error={quietFieldError(form.formState.errors.club?.message, details.club)}
              onChange={(club) => form.setValue("club", club, { shouldValidate: true, shouldDirty: true })}
            />
            <label className="flex min-h-12 items-center gap-3 border border-line bg-ivory px-3 text-base">
              <input
                type="checkbox"
                className="shrink-0"
                disabled={memberLookup || details.participantRole === "drr_designate"}
                style={{ width: "1.25rem", height: "1.25rem", minHeight: "1.25rem", accentColor: "#0c1424" }}
                checked={councilMember}
                onChange={(event) => {
                  form.setValue("councilMember", event.target.checked, { shouldValidate: true })
                  if (!event.target.checked) {
                    form.setValue("councilPosition", "")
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
                <p className="border border-line bg-ivory px-3 py-3 text-sm text-ink" role="status">
                  {registrationOffer.hostCouncilWindow
                    ? `Council members may use Opening (${feeLabel}) while the committee window is open.`
                    : categoryMessage}
                </p>
                <SelectField label="Council position" disabled={memberLookup} error={quietFieldError(form.formState.errors.councilPosition?.message, details.councilPosition)} {...form.register("councilPosition")}>
                  <option value="">Select your council position</option>
                  {COUNCIL_POSITIONS.map((position) => (
                    <option key={position} value={position}>{position}</option>
                  ))}
                </SelectField>
              </>
            ) : null}
            <Input label="Club position" disabled={memberLookup} error={quietFieldError(form.formState.errors.designation?.message, details.designation)} {...form.register("designation")} />
            <fieldset data-field="districtZone" disabled={memberLookup} className="grid scroll-mt-28 gap-2 border-0 p-0">
              <legend className="text-sm">Zone</legend>
              <div role="radiogroup" aria-label="Zone" className="grid grid-cols-2 gap-2">
                {DISTRICT_ZONES.map((zone) => (
                  <label key={zone} className="flex min-h-11 items-center gap-3 border border-line bg-paper px-3 text-base">
                    <input type="radio" value={zone} disabled={memberLookup} {...form.register("districtZone")} style={{ width: "1.25rem", height: "1.25rem", minHeight: "1.25rem", accentColor: "#0c1424" }} />
                    {zone}
                  </label>
                ))}
              </div>
              <FieldNote message={quietFieldError(form.formState.errors.districtZone?.message, details.districtZone)} />
            </fieldset>
            <SelectField label="T-shirt size" disabled={memberLookup} error={quietFieldError(form.formState.errors.tshirtSize?.message, details.tshirtSize)} {...form.register("tshirtSize")}>
              <option value="">Select a size</option>
              {TSHIRT_SIZES.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </SelectField>
            <Input
              label={`Emergency contact name${requirements.emergencyContact ? "" : " (optional)"}`}
              autoComplete="name"
              disabled={memberLookup}
              error={quietFieldError(form.formState.errors.emergencyContactName?.message, details.emergencyContactName)}
              {...form.register("emergencyContactName")}
            />
            <Input
              label={`Emergency contact number${requirements.emergencyContact ? "" : " (optional)"}`}
              autoComplete="tel"
              inputMode="tel"
              disabled={memberLookup}
              error={quietFieldError(form.formState.errors.emergencyContactPhone?.message, details.emergencyContactPhone)}
              {...form.register("emergencyContactPhone")}
            />
            <SelectField
              label={`Dietary preference${requirements.dietary ? "" : " (optional)"}`}
              disabled={memberLookup}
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
            disabled={memberLookup}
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
              disabled={memberLookup}
              error={photographNote}
              onChange={(file) => {
                setPhotograph(file)
                setPhotographNote("")
              }}
            />
            {categoryBlocked ? (
              <p className="border border-line bg-ivory px-3 py-3 text-sm text-ink" role="status">
                {categoryMessage}
              </p>
            ) : null}
            <button className="register-next btn min-h-12 w-full text-base" disabled={memberLookup || categoryBlocked}>Next</button>
            </fieldset>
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
                <p className="border border-line bg-ivory px-3 py-3 text-sm text-ink" role="status">
                  {categoryMessage}
                </p>
              ) : selected ? (
                <article className="min-w-0 max-w-full border border-line bg-ivory p-4">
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
              <div className="min-w-0 max-w-full border border-line bg-ivory p-4">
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
                <div className="border border-cranberry-bright/50 bg-[rgb(210_33_99_/_.10)] px-4 py-3 text-sm text-ink" role="status">
                  <p className="font-semibold text-navy">Payment hold: {checkoutClock || formatCheckoutCountdown(checkoutExpiresAt)}</p>
                  <p className="mt-1 text-slate">
                    Your place is frozen while you pay in your banking app. Submit the screenshot before this timer ends, or you will return to the start of registration.
                  </p>
                </div>
              ) : null}
              <p className="text-sm text-slate">Your seat is confirmed once your payment is verified. A message on your screen or in your banking app is not a confirmation on its own.</p>
              {applied ? <p className="text-sm text-slate">{applied.name} applied. {formatInrFromPaise(applied.discountPaise)} is taken off the open fee.</p> : null}
              <CopyRow label="Amount to pay" value={formatInrFromPaise(payablePaise)} />
              <div className="grid min-w-0 max-w-full gap-4 border border-line bg-paper px-4 py-4">
                <p className="font-semibold text-ink">Pay by bank transfer</p>
                <ol className="grid gap-2 text-sm text-ink">
                  <li>1. Transfer {formatInrFromPaise(payablePaise)} to the district account.</li>
                  <li>2. Upload the payment screenshot.</li>
                  <li>3. Wait for finance to confirm it.</li>
                </ol>
                <p className="text-sm text-slate">{paymentReviewNote}</p>
                <dl className="border border-line bg-ivory px-4">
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
                  <input value={manualReference} onChange={(event) => { setDirty(true); setManualReference(event.target.value) }} className="border border-line bg-ivory px-3 py-3 text-base" />
                </label>
                <button type="button" disabled={pending} className="btn min-h-12 w-full text-base" onClick={() => void payManual()}>
                  {pending ? "Submitting…" : "Submit for finance review"}
                </button>
              </div>
            </div>
          ) : null}
        </StepSection>
      ) : null}
      {memberToast ? <Toast onDismiss={() => setMemberToast("")}>{memberToast}</Toast> : null}
    </div>
  )
}

function StepSection({ id, title, open, summary, onEdit, children }: { id: number; title: string; open: boolean; summary: string; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <section
      id={`register-step-${id}`}
      className={`min-w-0 max-w-full scroll-mt-28 overflow-hidden ${open ? "bg-transparent" : "hidden border border-line bg-paper lg:block"}`}
    >
      <div className={`flex min-w-0 items-start justify-between gap-3 ${open ? "pb-1" : "border-b border-line px-4 py-3"}`}>
        {onEdit ? (
          <button type="button" className="min-h-11 min-w-0 flex-1 overflow-hidden text-left" onClick={onEdit}>
            <span className="block font-serif text-2xl text-navy">0{id} {title}</span>
            <span className="mt-1 block truncate text-sm text-slate">{summary}</span>
          </button>
        ) : (
          <h2 className="min-w-0 font-serif text-3xl text-navy lg:text-2xl lg:text-gold">{title}</h2>
        )}
        {onEdit ? (
          <button type="button" className="min-h-11 shrink-0 px-3 text-sm underline decoration-gold" onClick={onEdit}>
            Edit
          </button>
        ) : null}
      </div>
      {open ? <div className="min-w-0 max-w-full pt-2 lg:p-4">{children}</div> : null}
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
    <div className="grid min-w-0 max-w-full gap-3 border border-line bg-paper p-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-navy">Coupon code</p>
        <p className="mt-1 text-sm text-slate">Optional. Leave this blank unless you have an offer code.</p>
      </div>
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Coupon code"
          className="min-h-12 min-w-0 w-full border border-line bg-ivory px-3 py-3"
        />
        <button type="button" className="inline-flex min-h-12 shrink-0 items-center justify-center border border-navy px-5 font-semibold" disabled={pending} onClick={onApply}>
          {pending ? "Checking…" : "Apply"}
        </button>
      </div>
      {applied ? (
        <p className="text-sm text-navy">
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

const DRAFT_KEY = "sovereign-summit-registration-draft-v2"

function newIdempotencyKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return `reg-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
}

function PriceBreakdown({ name, pricePaise, discountPaise, payablePaise, council }: { name: string; pricePaise: number; discountPaise: number; payablePaise: number; council: boolean }) {
  return (
    <div className="grid min-w-0 max-w-full gap-2 border border-line bg-paper p-4 text-sm">
      {council ? <p className="text-slate">Council registration uses the Opening fee, shown here as the amount to transfer.</p> : null}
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
    <div className="flex min-w-0 items-start justify-between gap-3 border border-line bg-ivory px-4 py-2">
      <p className="min-w-0 flex-1 overflow-hidden">
        <span className="text-sm text-slate">{label}</span>
        <span className="mt-1 block break-words font-semibold">{value}</span>
      </p>
      <CopyButton value={value} />
    </div>
  )
}

function SelectField({ label, error, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string }) {
  return (
    <label data-field={props.name} className="grid scroll-mt-28 gap-2 text-sm">
      {label}
      <select {...props} aria-invalid={error ? true : undefined} className={`w-full border bg-paper px-3 py-3 text-base disabled:cursor-not-allowed disabled:bg-ivory ${error ? "border-gold-deep" : "border-line"}`}>
        {children}
      </select>
      <FieldNote message={error} />
    </label>
  )
}

function Input({ label, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <label data-field={props.name} className="grid scroll-mt-28 gap-2 text-sm">
      {label}
      <input {...props} aria-invalid={error ? true : undefined} className={`w-full border bg-paper px-3 py-3 text-base disabled:cursor-not-allowed disabled:bg-ivory ${error ? "border-gold-deep" : "border-line"}`} />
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
      <label htmlFor={field} className="text-sm">{label}</label>
      <input
        ref={inputRef}
        id={field}
        type="file"
        accept={imagesOnly ? "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" : "image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"}
        aria-invalid={error || localError ? true : undefined}
        disabled={disabled}
        className={`w-full min-w-0 max-w-full border bg-paper px-3 py-3 text-base file:mr-3 file:border-0 file:bg-navy file:px-3 file:py-2 file:text-sm file:text-ivory disabled:cursor-not-allowed disabled:bg-ivory ${error || localError ? "border-gold-deep" : "border-line"}`}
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
    <label className="flex min-h-12 min-w-0 max-w-full items-start gap-3 border border-line bg-paper px-3 py-3 text-base">
      <input type="checkbox" className="mt-0.5 shrink-0" style={{ width: "1.25rem", height: "1.25rem", minHeight: "1.25rem", accentColor: "#0c1424" }} checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="min-w-0 flex-1 break-words">{label} <a className="underline decoration-gold" href={href} target="_blank" rel="noopener noreferrer">Read</a></span>
    </label>
  )
}
