import "server-only"
import { randomBytes } from "node:crypto"
import nodemailer from "nodemailer"
import type SMTPPool from "nodemailer/lib/smtp-pool"
import type { Transporter } from "nodemailer"
import {
  gmailAppPassword,
  isEmailConfigured,
  isSmtpConfigured,
  mailFromAddress,
  mailFromName,
  mailReplyTo,
  smtpHost,
  smtpPass,
  smtpPort,
  smtpSecure,
  smtpUser,
} from "@/lib/env"
import { REGISTRATION_FROM_ADDRESS, REGISTRATION_FROM_NAME } from "@/domain/registration-mail"

let transport: Transporter | null = null
let verified = false
let lastSendAt = 0

/** Personal Gmail needs slow spacing so Google is less likely to throttle or spam-folder the stream. */
export const GMAIL_SEND_GAP_MS = 25_000

export function isGmailSender(): boolean {
  if (!isSmtpConfigured()) return Boolean(gmailAppPassword())
  const host = (smtpHost() || "").toLowerCase()
  const user = (smtpUser() || mailFromAddress() || "").toLowerCase()
  return host.includes("gmail.com") || host.includes("googlemail.com") || user.endsWith("@gmail.com")
}

function smtpPoolOptions(): SMTPPool.Options {
  const gmail = isGmailSender()
  const pacing = {
    pool: true as const,
    maxConnections: 1,
    maxMessages: gmail ? 20 : 50,
    // Gmail: roughly one message every 25s. Other SMTP: about one per second.
    rateDelta: gmail ? GMAIL_SEND_GAP_MS : 1000,
    rateLimit: 1,
  }

  if (isSmtpConfigured()) {
    return {
      ...pacing,
      host: smtpHost(),
      port: smtpPort(),
      secure: smtpSecure(),
      auth: { user: smtpUser()!, pass: smtpPass()! },
    }
  }
  const pass = gmailAppPassword()
  if (!pass) throw new Error("Email transport is not configured.")
  return {
    ...pacing,
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: REGISTRATION_FROM_ADDRESS, pass },
  }
}

export function mailFrom(): { name: string; address: string } {
  // Keep From identical to the authenticated mailbox — Gmail spam-scores mismatches hard.
  if (isGmailSender()) {
    const address = (isSmtpConfigured() ? smtpUser() : null) || REGISTRATION_FROM_ADDRESS
    return { name: mailFromName() || REGISTRATION_FROM_NAME, address }
  }
  if (isSmtpConfigured()) {
    return { name: mailFromName(), address: mailFromAddress()! }
  }
  return { name: REGISTRATION_FROM_NAME, address: REGISTRATION_FROM_ADDRESS }
}

export function mailReplyAddress(): string {
  if (isGmailSender()) return mailFrom().address
  if (isSmtpConfigured()) return mailReplyTo() ?? mailFromAddress()!
  return REGISTRATION_FROM_ADDRESS
}

export function getMailTransport(): Transporter {
  if (!isEmailConfigured()) throw new Error("Email is not configured.")
  if (!transport) {
    transport = nodemailer.createTransport(smtpPoolOptions())
  }
  return transport
}

export async function verifyMailTransport(): Promise<boolean> {
  if (!isEmailConfigured()) return false
  const active = getMailTransport()
  if (verified) return true
  await active.verify()
  verified = true
  return true
}

function normalizeRecipient(to: string): string {
  return to.trim().toLowerCase()
}

function isPlausibleEmail(to: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)
}

async function respectGmailGap(): Promise<void> {
  if (!isGmailSender()) return
  const elapsed = Date.now() - lastSendAt
  if (lastSendAt > 0 && elapsed < GMAIL_SEND_GAP_MS) {
    await new Promise((resolve) => setTimeout(resolve, GMAIL_SEND_GAP_MS - elapsed))
  }
}

export async function sendMail(args: {
  to: string
  subject: string
  html: string
  text: string
  attachments?: import("nodemailer/lib/mailer").Attachment[]
  /** When set, clients (incl. Gmail) treat this as a reply in the same thread. */
  inReplyTo?: string
  references?: string
}): Promise<{ messageId: string }> {
  const to = normalizeRecipient(args.to)
  if (!isPlausibleEmail(to)) throw new Error("invalid_recipient")

  const active = getMailTransport()
  if (!verified) {
    try {
      await active.verify()
      verified = true
    } catch {
      // Proceed; sendMail will surface the failure.
    }
  }

  await respectGmailGap()

  const from = mailFrom()
  const messageId = `<${Date.now()}.${randomBytes(8).toString("hex")}@${from.address.split("@")[1] || "gmail.com"}>`
  const headers: Record<string, string> = {
    "X-Entity-Ref-ID": randomBytes(12).toString("hex"),
    "X-Auto-Response-Suppress": "OOF, AutoReply",
  }
  if (args.inReplyTo) headers["In-Reply-To"] = args.inReplyTo
  if (args.references) headers.References = args.references

  await active.sendMail({
    from,
    replyTo: mailReplyAddress(),
    to,
    subject: args.subject.trim(),
    html: args.html,
    text: args.text,
    attachments: args.attachments,
    messageId,
    inReplyTo: args.inReplyTo,
    references: args.references,
    // Transactional one-to-one mail — avoid bulk/list headers that look like campaigns.
    headers,
  })

  lastSendAt = Date.now()
  return { messageId }
}
