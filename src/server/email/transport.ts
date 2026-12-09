import "server-only"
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

function smtpPoolOptions(): SMTPPool.Options {
  if (isSmtpConfigured()) {
    return {
      pool: true,
      maxConnections: 1,
      maxMessages: 50,
      rateDelta: 1000,
      rateLimit: 1,
      host: smtpHost(),
      port: smtpPort(),
      secure: smtpSecure(),
      auth: { user: smtpUser()!, pass: smtpPass()! },
    }
  }
  const pass = gmailAppPassword()
  if (!pass) throw new Error("Email transport is not configured.")
  return {
    pool: true,
    maxConnections: 1,
    maxMessages: 50,
    rateDelta: 1000,
    rateLimit: 1,
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: REGISTRATION_FROM_ADDRESS, pass },
  }
}

export function mailFrom(): { name: string; address: string } {
  if (isSmtpConfigured()) {
    return { name: mailFromName(), address: mailFromAddress()! }
  }
  return { name: REGISTRATION_FROM_NAME, address: REGISTRATION_FROM_ADDRESS }
}

export function mailReplyAddress(): string {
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

export async function sendMail(args: {
  to: string
  subject: string
  html: string
  text: string
  attachments?: import("nodemailer/lib/mailer").Attachment[]
}): Promise<void> {
  const active = getMailTransport()
  if (!verified) {
    try {
      await active.verify()
      verified = true
    } catch {
      // Proceed; sendMail will surface the failure.
    }
  }
  await active.sendMail({
    from: mailFrom(),
    replyTo: mailReplyAddress(),
    to: args.to,
    subject: args.subject,
    html: args.html,
    text: args.text,
    attachments: args.attachments,
  })
}
