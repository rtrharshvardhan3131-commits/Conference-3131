/**
 * One-off visual preview of the welcome email.
 * Does not touch email_outbox, auth users, or environment files.
 *
 * Usage:
 *   npx tsx --env-file=.env.local scripts/send-welcome-look-preview.ts
 *
 * Optional:
 *   WELCOME_LOOK_PREVIEW_TO=you@example.com
 */
import nodemailer from "nodemailer"
import { buildWelcomeEmail } from "../src/server/email/welcome-template"

const previewTo = process.env.WELCOME_LOOK_PREVIEW_TO?.trim() || "rtr.harshvardhan3131@gmail.com"
const smtpUser = process.env.SMTP_USER?.trim() || process.env.GMAIL_FROM?.trim() || "rtr.harshvardhan3131@gmail.com"
const liveAppUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://rotaractsovereignsummit.org"
).replace(/\/$/, "")

async function main() {
  const pass = (process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS || "").replaceAll(" ", "")
  if (!pass) {
    console.error("GMAIL_APP_PASSWORD or SMTP_PASS missing")
    process.exit(1)
  }

  const loginUrl = `${liveAppUrl}/login`
  const content = buildWelcomeEmail({
    fullName: "Sample Registrant",
    email: "sample.registrant@example.com",
    reference: "SS27-LOOK01",
    participantRoleLabel: "Rotaractor",
    club: "Rotaract Club of Bavdhan Pioneers",
    designation: "Club Secretary",
    zone: "Zone 3",
    slabName: "Early Bird",
    amountLabel: "₹1,499",
    loginUrl,
    oneTimePassword: "PreviewOnly1",
    supportMailbox: smtpUser,
  })

  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: (process.env.SMTP_SECURE || "true") !== "false",
    auth: {
      user: process.env.SMTP_USER?.trim() || smtpUser,
      pass,
    },
  })

  const info = await transport.sendMail({
    from: { name: "Rotaract District 3131", address: smtpUser },
    to: previewTo,
    replyTo: smtpUser,
    subject: `[LOOK PREVIEW] ${content.subject}`,
    html: content.html,
    text: content.text,
    attachments: content.attachments,
  })

  console.log(
    JSON.stringify(
      {
        ok: true,
        purpose: "final_look_preview_only",
        previewTo,
        shownRegistrantEmail: "sample.registrant@example.com",
        subject: `[LOOK PREVIEW] ${content.subject}`,
        loginUrl,
        messageId: info.messageId,
        response: info.response,
        note: "This script does not change outbox, auth, or env. Production welcome mail still uses the registration email.",
      },
      null,
      2,
    ),
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
