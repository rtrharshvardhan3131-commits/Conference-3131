import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { connection } from "next/server"
import { RegistrationPass } from "@/components/public/registration-pass"
import { StatusTracker } from "@/components/public/status-tracker"
import { PageIntro } from "@/components/public/page-intro"
import { SummitLoader } from "@/components/ui/summit-loader"
import { createAdminClient } from "@/lib/supabase/admin"
import { supabaseSecretKey } from "@/lib/env"
import { readRegistrationAccess, readRegistrationReceipt, setRegistrationAccess } from "@/server/access-cookie"
import { getActor } from "@/server/session"
import { getCachedPublicSite } from "@/server/content"

export const metadata: Metadata = { title: "Registration status", robots: { index: false, follow: false } }

export default function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<SummitLoader label="Checking your registration" fullscreen />}>
      <ConfirmationBody searchParams={searchParams} />
    </Suspense>
  )
}

function noticeValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? ""
  return value ?? ""
}

function SubmittedSuccess({
  email,
  reference,
  paymentReviewNote,
}: {
  email?: string | null
  reference?: string | null
  paymentReviewNote: string
}) {
  return (
    <>
      <PageIntro
        eyebrow={reference || "Registration"}
        title="Registration submitted"
        summary="Your registration was submitted successfully. A confirmation email will be sent to you with the details."
      />
      <div className="container-summit max-w-2xl py-8 md:py-16">
        <div className="border border-line bg-paper px-4 py-4">
          <p className="font-serif text-2xl text-navy">Check your email</p>
          <p className="mt-2 text-sm text-slate">
            {email ? (
              <>
                A confirmation email will be sent to <span className="font-semibold text-ink">{email}</span> with your
                registration details. Please go through it.
              </>
            ) : (
              <>A confirmation email will be sent to the address you used on the form. Please go through it.</>
            )}
          </p>
          <p className="mt-3 text-sm text-slate">
            Your seat is confirmed only after finance verifies the bank transfer. {paymentReviewNote}
          </p>
        </div>
        <div className="mt-6 border border-line bg-paper p-4">
          <h2 className="font-semibold text-ink">What happens next</h2>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm text-slate">
            <li>Watch your inbox (and spam/promotions) for the registration email.</li>
            <li>Keep your payment screenshot and bank reference handy.</li>
            <li>Finance will verify the transfer, then your place is confirmed.</li>
          </ol>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/register/status" className="btn inline-flex min-h-12">
            Check registration status
          </Link>
          <Link href="/" className="inline-flex min-h-12 items-center px-4 underline decoration-gold underline-offset-4">
            Back to home
          </Link>
        </div>
      </div>
    </>
  )
}

async function ConfirmationBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await connection()
  const params = await searchParams
  const notice = noticeValue(params.notice)
  const receiptToken = noticeValue(params.receipt)
  const referenceParam = noticeValue(params.reference).trim().toUpperCase()
  const justSubmitted = notice === "submitted"
  const site = await getCachedPublicSite()

  if (!supabaseSecretKey()) {
    if (justSubmitted) {
      return <SubmittedSuccess reference={referenceParam || null} paymentReviewNote={site.event.paymentReviewNote} />
    }
    return <PageIntro eyebrow="Registration" title="Status unavailable" summary="The database is not connected, so a confirmation cannot be shown." />
  }

  const fromReceipt = readRegistrationReceipt(receiptToken)
  const fromCookie = await readRegistrationAccess()
  const registrationId = fromReceipt || fromCookie
  if (fromReceipt && fromReceipt !== fromCookie) {
    await setRegistrationAccess(fromReceipt)
  }

  const actor = await getActor()
  const admin = createAdminClient()
  let data: {
    id: string
    reference: string
    full_name: string
    club: string | null
    status: string
    amount_paise: number
    slab_name_snapshot: string
    email: string
    user_id: string | null
    government_id_path: string | null
    photograph_path: string | null
    payment_method: string | null
  } | null = null

  if (registrationId) {
    const result = await admin
      .from("registrations")
      .select("id, reference, full_name, club, status, amount_paise, slab_name_snapshot, email, user_id, government_id_path, photograph_path, payment_method")
      .eq("id", registrationId)
      .limit(1)
      .maybeSingle()
    data = result.data
  }

  if (!data && referenceParam) {
    const result = await admin
      .from("registrations")
      .select("id, reference, full_name, club, status, amount_paise, slab_name_snapshot, email, user_id, government_id_path, photograph_path, payment_method")
      .eq("reference", referenceParam)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    data = result.data
    if (data) await setRegistrationAccess(data.id)
  }

  if (!data && actor && !registrationId) {
    const result = await admin
      .from("registrations")
      .select("id, reference, full_name, club, status, amount_paise, slab_name_snapshot, email, user_id, government_id_path, photograph_path, payment_method")
      .eq("user_id", actor.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    data = result.data
  }

  if (!data) {
    if (justSubmitted) {
      return <SubmittedSuccess reference={referenceParam || null} paymentReviewNote={site.event.paymentReviewNote} />
    }
    if (!registrationId && !actor && !referenceParam) {
      return (
        <PageIntro
          eyebrow="Registration"
          title="Sign in to view your status"
          summary="A confirmation is shown only after you submit registration, or after you sign in with the same email."
        />
      )
    }
    return (
      <PageIntro
        eyebrow="Registration"
        title="No registration was found"
        summary="If you just submitted, open the confirmation link from your email or sign in with the same email you used on the form."
      />
    )
  }

  if (actor && data.user_id && data.user_id !== actor.id && !registrationId && !referenceParam && !justSubmitted) {
    return (
      <PageIntro
        eyebrow="Registration"
        title="No registration was found"
        summary="If you just submitted, open the confirmation link from your email or sign in with the same email you used on the form."
      />
    )
  }

  const confirmed = data.status === "confirmed"
  const submittedForReview =
    !confirmed &&
    (justSubmitted ||
      data.status === "pending_payment" ||
      data.status === "payment_submitted" ||
      data.payment_method === "manual")

  const { data: payment } = await admin
    .from("payments")
    .select("proof_path, provider, payment_method, manual_reference")
    .eq("registration_id", data.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  const { data: mailed } = await admin
    .from("notification_logs")
    .select("id")
    .eq("registration_id", data.id)
    .eq("status", "sent")
    .in("template", ["registration_submitted", "registration_confirmed"])
    .limit(1)
    .maybeSingle()

  const title = confirmed
    ? "Registration confirmed"
    : submittedForReview
      ? "Registration submitted"
      : notice === "failed"
        ? "Payment not completed"
        : notice === "invalid"
          ? "Payment could not be verified"
          : "Payment not confirmed"

  const summary = confirmed
    ? "This registration is confirmed. Keep the Rotary ID for check-in."
    : submittedForReview
      ? "Your registration was submitted successfully. A confirmation email will be sent to you with the details."
      : "This registration is not confirmed. A browser message alone does not count as payment."

  const nextCopy = confirmed
    ? "Your place is confirmed. Keep this Rotary ID for check-in. The programme appears on the agenda page as sessions are published."
    : submittedForReview
      ? `Check ${data.email} for your registration details. Finance still needs to verify the bank transfer before your place is confirmed. ${site.event.paymentReviewNote}`
      : payment?.provider === "manual"
        ? `${site.event.paymentReviewNote} A screenshot does not confirm the registration.`
        : "If the payment failed or was cancelled, you can return to registration and try again. A redirect alone does not confirm the place."

  return (
    <>
      <PageIntro eyebrow={data.reference} title={title} summary={summary} />
      <div className="container-summit max-w-2xl py-8 md:py-16">
        {submittedForReview ? (
          <div className="border border-line bg-paper px-4 py-4">
            <p className="font-serif text-2xl text-navy">Check your email</p>
            <p className="mt-2 text-sm text-slate">
              A confirmation email will be sent to <span className="font-semibold text-ink">{data.email}</span> with all the
              details. Please go through it. Your seat is confirmed only after finance verifies the payment.
            </p>
          </div>
        ) : null}
        <div className={submittedForReview ? "mt-6" : undefined}>
          <StatusTracker status={data.status} />
        </div>
        <div className="mt-6 border border-line bg-paper p-4">
          <h2 className="font-semibold text-ink">What happens next</h2>
          <p className="mt-2 text-sm text-slate">{nextCopy}</p>
          {!confirmed && payment?.manual_reference ? (
            <p className="mt-2 text-sm text-slate">Payment reference {payment.manual_reference}</p>
          ) : null}
        </div>
        <div className="mt-6">
          <RegistrationPass
            reference={data.reference}
            name={data.full_name}
            club={data.club || "Club not recorded"}
            slab={data.slab_name_snapshot}
            amountPaise={data.amount_paise}
            status={data.status.replaceAll("_", " ")}
            paid={confirmed}
          />
          {data.government_id_path ? (
            <p className="mt-6 text-slate">Your government ID is on file with the organising committee.</p>
          ) : null}
          {data.photograph_path ? (
            <p className="mt-3 text-slate">Your professional photograph is on file with the organising committee.</p>
          ) : null}
          {payment?.proof_path ? (
            <p className="mt-3 text-slate">Your payment screenshot is with the finance team. It does not confirm this registration.</p>
          ) : null}
          {mailed || submittedForReview ? (
            <p className="mt-3 text-slate">
              {mailed
                ? `A copy of these details was sent to ${data.email}.`
                : `If the email is not in your inbox, check spam or promotions for a message to ${data.email}.`}
            </p>
          ) : null}
          <Link href="/delegate" className="btn mt-8 inline-flex min-h-12">
            Delegate portal
          </Link>
        </div>
      </div>
    </>
  )
}
