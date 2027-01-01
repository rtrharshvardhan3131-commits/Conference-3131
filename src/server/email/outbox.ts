import "server-only"
import { formatInrFromPaise } from "@/domain/money"
import { participantRoleLabel } from "@/domain/participant-role"
import { resolveWelcomeAmountPaise } from "@/domain/welcome-amount"
import { isEmailConfigured, isLocalAppOrigin, publicAppUrl } from "@/lib/env"
import { createAdminClient } from "@/lib/supabase/admin"
import { provisionWelcomeCredentials } from "@/server/delegate-account"
import { logServerError } from "@/server/errors"
import { isGmailSender, sendMail, verifyMailTransport } from "@/server/email/transport"
import { buildWelcomeEmail } from "@/server/email/welcome-template"

const MAX_ATTEMPTS = 5
/** Keep Gmail batches small so a payment spike cannot blast dozens of messages at once. */
const BATCH_SIZE = 12
const GMAIL_BATCH_SIZE = 6

type OutboxRow = {
  id: string
  registration_id: string
  type: string
  to_email: string
  status: string
  attempts: number
  last_error: string | null
}

type ProcessResult = {
  claimed: number
  sent: number
  failed: number
  skipped: number
}

async function markFailed(id: string, message: string) {
  const admin = createAdminClient()
  await admin
    .from("email_outbox")
    .update({
      status: "failed",
      last_error: message.slice(0, 500),
    })
    .eq("id", id)
}

async function markSent(id: string) {
  const admin = createAdminClient()
  await admin
    .from("email_outbox")
    .update({
      status: "sent",
      last_error: null,
      sent_at: new Date().toISOString(),
    })
    .eq("id", id)
}

async function claimRow(row: OutboxRow): Promise<OutboxRow | null> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from("email_outbox")
    .update({
      status: "sending",
      attempts: row.attempts + 1,
    })
    .eq("id", row.id)
    .in("status", ["queued", "failed"])
    .lt("attempts", MAX_ATTEMPTS)
    .select("id, registration_id, type, to_email, status, attempts, last_error")
    .maybeSingle()
  if (error || !data) return null
  return data as OutboxRow
}

async function sendWelcomeForRegistration(args: {
  registrationId: string
  toEmail: string
}): Promise<void> {
  const admin = createAdminClient()
  const { data: registration, error } = await admin
    .from("registrations")
    .select(
      "id, reference, rotary_id, email, full_name, club, designation, district_zone, participant_role, slab_name_snapshot, amount_paise, status",
    )
    .eq("id", args.registrationId)
    .maybeSingle()
  if (error || !registration) throw new Error("registration_not_found")

  const { data: payment } = await admin
    .from("payments")
    .select("amount_paise, status")
    .eq("registration_id", registration.id)
    .eq("status", "captured")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  const { data: settings } = await admin
    .from("event_settings")
    .select("host_club_name, host_club_logo_url, support_mailbox")
    .eq("id", 1)
    .maybeSingle()

  const { oneTimePassword } = await provisionWelcomeCredentials(registration.email, registration.full_name)
  const loginUrl = `${publicAppUrl()}/login`
  if (isLocalAppOrigin(loginUrl)) throw new Error("login_url_must_be_public")
  const rotaryId = String(registration.rotary_id ?? registration.reference ?? "").trim()
  if (!rotaryId) throw new Error("rotary_id_missing")
  const amountPaise = resolveWelcomeAmountPaise({
    paymentAmountPaise: payment?.amount_paise,
    registrationAmountPaise: registration.amount_paise,
    slabName: registration.slab_name_snapshot,
  })
  const content = buildWelcomeEmail({
    fullName: registration.full_name,
    email: registration.email,
    reference: rotaryId,
    participantRole: registration.participant_role,
    participantRoleLabel: participantRoleLabel(registration.participant_role) || registration.participant_role || "Rotaractor",
    club: registration.club,
    designation: registration.designation,
    zone: registration.district_zone,
    slabName: registration.slab_name_snapshot || "Registration",
    amountLabel: formatInrFromPaise(amountPaise),
    loginUrl,
    oneTimePassword,
    hostClubName: settings?.host_club_name,
    hostClubLogoUrl: settings?.host_club_logo_url,
    supportMailbox: settings?.support_mailbox,
  })

  await sendMail({
    to: args.toEmail,
    subject: content.subject,
    html: content.html,
    text: content.text,
    attachments: content.attachments,
  })
}

async function processOne(row: OutboxRow): Promise<"sent" | "failed"> {
  try {
    if (row.type !== "welcome") throw new Error(`unsupported_type:${row.type}`)
    await sendWelcomeForRegistration({
      registrationId: row.registration_id,
      toEmail: row.to_email,
    })
    await markSent(row.id)
    return "sent"
  } catch (error) {
    const message = error instanceof Error ? error.message : "send_failed"
    logServerError("email_outbox", error)
    await markFailed(row.id, message)
    return "failed"
  }
}

export async function processEmailOutbox(options?: { limit?: number; ids?: string[] }): Promise<ProcessResult> {
  const result: ProcessResult = { claimed: 0, sent: 0, failed: 0, skipped: 0 }
  try {
    if (!isEmailConfigured()) {
      result.skipped = 1
      return result
    }
    try {
      await verifyMailTransport()
    } catch (error) {
      logServerError("email_transport_verify", error)
    }

    const admin = createAdminClient()
    const batchLimit = options?.limit ?? (isGmailSender() ? GMAIL_BATCH_SIZE : BATCH_SIZE)
    let query = admin
      .from("email_outbox")
      .select("id, registration_id, type, to_email, status, attempts, last_error")
      .in("status", ["queued", "failed"])
      .lt("attempts", MAX_ATTEMPTS)
      .order("created_at", { ascending: true })
      .limit(batchLimit)

    if (options?.ids?.length) {
      query = admin
        .from("email_outbox")
        .select("id, registration_id, type, to_email, status, attempts, last_error")
        .in("id", options.ids)
        .order("created_at", { ascending: true })
    }

    const { data, error } = await query
    if (error) {
      logServerError("email_outbox_claim", error)
      return result
    }

    for (const row of (data ?? []) as OutboxRow[]) {
      const claimed = options?.ids?.length
        ? await forceClaim(row)
        : await claimRow(row)
      if (!claimed) continue
      result.claimed += 1
      const outcome = await processOne(claimed)
      if (outcome === "sent") result.sent += 1
      else result.failed += 1
    }
  } catch (error) {
    logServerError("email_outbox", error)
  }
  return result
}

async function forceClaim(row: OutboxRow): Promise<OutboxRow | null> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from("email_outbox")
    .update({
      status: "sending",
      attempts: row.attempts + 1,
      last_error: null,
    })
    .eq("id", row.id)
    .select("id, registration_id, type, to_email, status, attempts, last_error")
    .maybeSingle()
  if (error || !data) return null
  return data as OutboxRow
}

export async function requeueWelcomeEmail(outboxId: string): Promise<void> {
  const admin = createAdminClient()
  await admin
    .from("email_outbox")
    .update({
      status: "queued",
      last_error: null,
      attempts: 0,
      sent_at: null,
    })
    .eq("id", outboxId)
}

export async function sendTestWelcomeEmailTo(to: string): Promise<void> {
  if (!isEmailConfigured()) throw new Error("Email is not configured.")
  const admin = createAdminClient()
  const { data: settings } = await admin
    .from("event_settings")
    .select("host_club_name, host_club_logo_url, support_mailbox")
    .eq("id", 1)
    .maybeSingle()

  const loginUrl = `${publicAppUrl()}/login`
  let oneTimePassword = "PreviewPass1"
  try {
    const credentials = await provisionWelcomeCredentials(to, "Test Delegate")
    oneTimePassword = credentials.oneTimePassword
  } catch {
    // Preview/test may target a staff account; keep sample credentials.
  }

  const content = buildWelcomeEmail({
    fullName: "Test Delegate",
    email: to,
    reference: "R1234567",
    participantRole: "rotaractor",
    participantRoleLabel: "Rotaractor",
    club: "Rotaract Club of Example",
    designation: "President",
    zone: "Zone 1",
    slabName: "Early Bird",
    amountLabel: formatInrFromPaise(149900),
    loginUrl,
    oneTimePassword,
    hostClubName: settings?.host_club_name,
    hostClubLogoUrl: settings?.host_club_logo_url,
    supportMailbox: settings?.support_mailbox,
  })

  await sendMail({
    to,
    subject: `[TEST] ${content.subject}`,
    html: content.html,
    text: content.text,
    attachments: content.attachments,
  })
}

/** Fire-and-forget helper for payment confirm paths. Never throws to callers. */
export function enqueueOutboxProcessing(): void {
  void processEmailOutbox().catch((error) => logServerError("email_outbox_async", error))
}
