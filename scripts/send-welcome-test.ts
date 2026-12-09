import nodemailer from "nodemailer"
import { buildWelcomeEmail } from "../src/server/email/welcome-template"

const email = "rtr.harshvardhan3131@gmail.com"
const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001").replace(/\/$/, "")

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
  magicLinkUrl: `${appUrl}/login`,
  supportMailbox: email,
})

async function main() {
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replaceAll(" ", "")
  if (!pass) {
    console.error("GMAIL_APP_PASSWORD missing")
    process.exit(1)
  }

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
