import { randomInt } from "node:crypto"
import { createClient } from "@supabase/supabase-js"
import nodemailer from "nodemailer"
import { buildWelcomeEmail } from "../src/server/email/welcome-template"

const email = process.env.WELCOME_TEST_TO?.trim() || "rtr.harshvardhan3131@gmail.com"
const smtpUser = process.env.SMTP_USER?.trim() || process.env.GMAIL_FROM?.trim() || "rtr.harshvardhan3131@gmail.com"
const liveAppUrl = (
  process.env.WELCOME_TEST_APP_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://rotaractsovereignsummit.org"
).replace(/\/$/, "")

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"

function createDelegatePassword() {
  let password = ""
  for (let index = 0; index < 12; index += 1) password += alphabet[randomInt(alphabet.length)]
  return password
}

async function provisionWelcomeCredentials(to: string, fullName: string): Promise<string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error("Supabase admin env missing")
  const admin = createClient(url, key, { auth: { persistSession: false } })
  const oneTimePassword = createDelegatePassword()
  const created = await admin.auth.admin.createUser({
    email: to,
    password: oneTimePassword,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: { must_change_password: true },
  })
  if (!created.error && created.data.user) return oneTimePassword

  const { data: listed } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 })
  const existing = listed.users.find((user) => user.email?.toLowerCase() === to.toLowerCase())
  if (!existing) throw new Error(created.error?.message ?? "user_create_failed")

  const updated = await admin.auth.admin.updateUserById(existing.id, {
    password: oneTimePassword,
    app_metadata: { ...(existing.app_metadata ?? {}), must_change_password: true },
  })
  if (updated.error) throw new Error(updated.error.message)
  return oneTimePassword
}

async function main() {
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replaceAll(" ", "")
  if (!pass) {
    console.error("GMAIL_APP_PASSWORD missing")
    process.exit(1)
  }

  const loginUrl = `${liveAppUrl}/login`
  const oneTimePassword = await provisionWelcomeCredentials(email, "Harshvardhan Kale")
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
    loginUrl,
    oneTimePassword,
    supportMailbox: email,
  })

  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: smtpUser, pass },
  })

  const info = await transport.sendMail({
    from: { name: "Rotaract District 3131", address: smtpUser },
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
        loginUrl,
        appUrl: liveAppUrl,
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