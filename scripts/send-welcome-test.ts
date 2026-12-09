import nodemailer from "nodemailer"
import { createClient } from "@supabase/supabase-js"
import { buildWelcomeEmail } from "../src/server/email/welcome-template"

const email = "rtr.harshvardhan3131@gmail.com"
const liveAppUrl = (
  process.env.WELCOME_TEST_APP_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://rotaractsovereignsummit.org"
).replace(/\/$/, "")

async function magicLinkFor(to: string): Promise<string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return `${liveAppUrl}/login`
  const admin = createClient(url, key, { auth: { persistSession: false } })
  const redirectTo = `${liveAppUrl}/auth/callback`
  const { data, error } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: to,
    options: { redirectTo },
  })
  if (error || !data?.properties?.action_link) {
    console.warn("magic_link_fallback", error?.message ?? "missing_action_link")
    return `${liveAppUrl}/login`
  }
  return data.properties.action_link
}

async function main() {
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replaceAll(" ", "")
  if (!pass) {
    console.error("GMAIL_APP_PASSWORD missing")
    process.exit(1)
  }

  const magicLinkUrl = await magicLinkFor(email)
  const content = buildWelcomeEmail({
    fullName: "Harshvardhan Kale",
    email,
    reference: "SS27-TEST01",
    participantRoleLabel: "Rotaractor",
    club: "Rotaract Club of Bavdhan Pioneers",
    designation: "District General Secretary",
    zone: "Zone 3",
    slabName: "Early Bird",
    amountLabel: "₹1,499",
    magicLinkUrl,
    supportMailbox: email,
  })

  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: email, pass },
  })

  const info = await transport.sendMail({
    from: { name: "Rotaract District 3131", address: email },
    to: email,
    replyTo: email,
    subject: content.subject,
    html: content.html,
    text: content.text,
    attachments: content.attachments,
  })

  console.log(
    JSON.stringify(
      {
        ok: true,
        subject: content.subject,
        appUrl: liveAppUrl,
        portalStartsWith: magicLinkUrl.slice(0, 80),
        messageId: info.messageId,
        response: info.response,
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
