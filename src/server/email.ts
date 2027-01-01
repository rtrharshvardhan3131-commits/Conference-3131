import "server-only"
import { existsSync } from "node:fs"
import path from "node:path"
import nodemailer from "nodemailer"
import { formatInrFromPaise } from "@/domain/money"
import { participantRoleLabel } from "@/domain/participant-role"
import {
  REGISTRATION_FROM_ADDRESS,
  REGISTRATION_FROM_NAME,
  registrationMailHeadline,
  registrationMailLines,
  registrationMailSubject,
  type RegistrationMail,
} from "@/domain/registration-mail"
import { gmailAppPassword, isEmailConfigured, isSmtpConfigured, publicAppUrl } from "@/lib/env"
import { createAdminClient } from "@/lib/supabase/admin"
import { logServerError } from "@/server/errors"
import { sendMail } from "@/server/email/transport"

const districtLogoPath = path.join(process.cwd(), "public", "images", "rotaract-district-3131.png")

function shell(title: string, body: string): string {
  const logo = existsSync(districtLogoPath)
    ? `<img src="cid:district-logo" alt="Rotaract District 3131" width="120" style="display:block;height:auto;border:0;margin:0 auto 16px;" />`
    : ""
  return `<!doctype html><html><body style="margin:0;background:#0a101c;color:#18253a;font-family:Georgia,serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a101c;"><tr><td align="center" style="padding:36px 14px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#1a2438;">
  <tr><td style="padding:1px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf8f2;">
  <tr><td style="background:#0c1424;color:#c7a76c;padding:28px 32px;text-align:center;">
  ${logo}
  <p style="margin:0;font-family:Arial,sans-serif;letter-spacing:.22em;font-size:11px;text-transform:uppercase;">THE SOVEREIGN SUMMIT</p>
  </td></tr>
  <tr><td style="height:3px;background:#c7a76c;font-size:0;line-height:0;">&nbsp;</td></tr>
  <tr><td style="padding:32px;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;color:#18253a;">
  <h1 style="font-family:Georgia,serif;font-weight:500;font-size:30px;line-height:1.2;margin:0 0 18px;color:#0c1424;">${title}</h1>
  ${body}
  <p style="margin:24px 0 0;color:#5c677a;font-size:12px;letter-spacing:.04em;">Rotaract District 3131 · RIY 2026–27</p>
  </td></tr></table>
  </td></tr></table></td></tr></table></body></html>`
}

async function deliver(args: {
  template: string
  to: string
  subject: string
  html: string
  registrationId?: string
  campaignId?: string
}) {
  const admin = createAdminClient()
  if (args.registrationId) {
    const { data: existing } = await admin
      .from("notification_logs")
      .select("id")
      .eq("registration_id", args.registrationId)
      .eq("template", args.template)
      .eq("status", "sent")
      .maybeSingle()
    if (existing) return { status: "duplicate" as const }
  }
  if (!isEmailConfigured()) {
    await admin.from("notification_logs").insert({
      template: args.template,
      recipient: args.to,
      registration_id: args.registrationId ?? null,
      campaign_id: args.campaignId ?? null,
      status: "skipped_unconfigured",
    })
    return { status: "skipped_unconfigured" as const }
  }
  try {
    if (isSmtpConfigured()) {
      await sendMail({
        to: args.to,
        subject: args.subject,
        html: args.html,
        text: args.subject,
      })
    } else {
      const pass = gmailAppPassword()
      if (!pass) throw new Error("gmail_unconfigured")
      const transport = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user: REGISTRATION_FROM_ADDRESS, pass },
      })
      await transport.sendMail({
        from: { name: REGISTRATION_FROM_NAME, address: REGISTRATION_FROM_ADDRESS },
        to: args.to,
        replyTo: REGISTRATION_FROM_ADDRESS,
        subject: args.subject,
        html: args.html,
        attachments: existsSync(districtLogoPath)
          ? [{ filename: "rotaract-district-3131.png", path: districtLogoPath, cid: "district-logo" }]
          : undefined,
      })
    }
    await admin.from("notification_logs").insert({
      template: args.template,
      recipient: args.to,
      registration_id: args.registrationId ?? null,
      campaign_id: args.campaignId ?? null,
      status: "sent",
    })
    return { status: "sent" as const }
  } catch (error) {
    logServerError("email_send", error)
    await admin.from("notification_logs").insert({
      template: args.template,
      recipient: args.to,
      registration_id: args.registrationId ?? null,
      campaign_id: args.campaignId ?? null,
      status: "failed",
      error: "email_send_failed",
    })
    return { status: "failed" as const }
  }
}

export async function sendRegistrationEmail(mail: RegistrationMail & { registrationId: string }) {
  const lines = registrationMailLines(mail)
  const paragraphs = lines.map((line) => `<p style="margin:0 0 10px;">${escapeHtml(line)}</p>`).join("")
  const login = publicAppUrl()
  await deliver({
    template: mail.kind === "confirmed" ? "registration_confirmed" : "registration_submitted",
    to: mail.email,
    registrationId: mail.registrationId,
    subject: registrationMailSubject(mail),
    html: shell(
      registrationMailHeadline(mail),
      `<p style="margin:0 0 16px;">Dear ${escapeHtml(mail.name)},</p>${paragraphs}<p style="margin:22px 0 0;"><a href="${login}/login" style="display:inline-block;padding:12px 22px;background:#9b1b3a;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:.04em;">Open the delegate portal</a></p>`,
    ),
  })
}

export function registrationMailFromRow(row: {
  kind: RegistrationMail["kind"]
  full_name: string
  email: string
  phone: string
  participant_role: string
  rotary_id: string
  tshirt_size: string
  club: string
  designation: string
  district_zone: string
  council_member: boolean
  council_position: string
  reference: string
  slab_name_snapshot: string
  amount_paise: number
}): RegistrationMail {
  return {
    kind: row.kind,
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: participantRoleLabel(row.participant_role),
    rotaryId: row.rotary_id,
    tshirtSize: row.tshirt_size,
    club: row.club,
    designation: row.designation,
    zone: row.district_zone,
    councilMember: row.council_member,
    councilPosition: row.council_position,
    reference: row.reference,
    slabName: row.slab_name_snapshot,
    amountLabel: formatInrFromPaise(row.amount_paise),
  }
}

/** Notify the committee mailbox only. Never mail the submitter address — that turns the contact form into an open relay for bots. */
export async function sendEnquiryStaffNotice(args: {
  mailbox: string
  name: string
  email: string
  subject: string
  message: string
}) {
  await deliver({
    template: "enquiry_staff_notice",
    to: args.mailbox,
    subject: `Contact form · ${args.subject}`.slice(0, 160),
    html: shell(
      "New contact message",
      `<p><strong>${escapeHtml(args.name)}</strong> &lt;${escapeHtml(args.email)}&gt;</p>
      <p><strong>Subject:</strong> ${escapeHtml(args.subject)}</p>
      <p>${escapeHtml(args.message).replaceAll("\n", "<br/>")}</p>
      <p style="color:#657084;font-size:13px;">Review this under Admin → Enquiries. Do not reply from this automated notice unless you intend to.</p>`,
    ),
  })
}

export async function sendCampaignEmail(args: {
  to: string
  subject: string
  body: string
  campaignId: string
}) {
  return deliver({
    template: "campaign",
    to: args.to,
    campaignId: args.campaignId,
    subject: args.subject,
    html: shell(escapeHtml(args.subject), `<p>${escapeHtml(args.body).replaceAll("\n", "<br/>")}</p>`),
  })
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}
