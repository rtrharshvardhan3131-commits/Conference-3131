import { existsSync } from "node:fs"
import path from "node:path"
import type { Attachment } from "nodemailer/lib/mailer"
import { hostClubs } from "@/content/host-clubs"
import { welcomeGreetingName } from "@/domain/greeting-name"

export type WelcomeEmailInput = {
  fullName: string
  email: string
  reference: string
  participantRoleLabel: string
  club: string
  designation: string
  zone: string
  slabName: string
  amountLabel: string
  loginUrl: string
  oneTimePassword: string
  hostClubName?: string | null
  hostClubLogoUrl?: string | null
  supportMailbox?: string | null
}

export type WelcomeEmailContent = {
  subject: string
  html: string
  text: string
  attachments: Attachment[]
}

const PAGE_BG = "#f6f1e7"
const PAPER = "#fffdf8"
const NAVY = "#0c1424"
const CRANBERRY = "#9b1b3a"
const SLATE = "#5a6578"
const LINE = "#e5e0d7"
const GOLD = "#c7a76c"

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function publicFile(...parts: string[]): string | null {
  const filePath = path.join(process.cwd(), "public", ...parts)
  return existsSync(filePath) ? filePath : null
}

function cidAttachment(cid: string, filename: string, filePath: string): Attachment {
  return {
    filename,
    path: filePath,
    cid,
    contentDisposition: "inline",
  }
}

function hostClubCid(id: string): string {
  return `host-club-${id}`
}

/** Inline logo attachments so Gmail and other clients do not depend on public URL fetches. */
export function welcomeEmailAttachments(): Attachment[] {
  const attachments: Attachment[] = []
  const district =
    publicFile("images", "district-3131-logo.png") ?? publicFile("images", "rotaract-district-3131.png")
  const summit = publicFile("email", "summit-logo.png") ?? publicFile("images", "sovereign-summit-logo.png")
  const reign = publicFile("images", "reign-logo.png")
  if (district) attachments.push(cidAttachment("district-logo", "district-3131-logo.png", district))
  if (summit) attachments.push(cidAttachment("summit-logo", "summit-logo.png", summit))
  if (reign) attachments.push(cidAttachment("reign-logo", "reign-logo.png", reign))

  for (const club of hostClubs) {
    const relative = club.logoSrc.replace(/^\//, "")
    const filePath = publicFile(...relative.split("/"))
    if (!filePath) continue
    attachments.push(cidAttachment(hostClubCid(club.id), path.basename(filePath), filePath))
  }
  return attachments
}

function summitLogoHtml(hasCid: boolean): string {
  if (hasCid) {
    return `<img src="cid:summit-logo" alt="The SOVEREIGN Summit" width="150" style="display:block;margin:0 auto;height:auto;border:0;max-width:150px;" />`
  }
  return `<p style="margin:0;font-family:Georgia,serif;font-size:18px;letter-spacing:.12em;color:${NAVY};text-align:center;">THE SOVEREIGN SUMMIT</p>`
}

function hostClubsRowHtml(attachmentCids: Set<string>): string {
  const cells = hostClubs.map((club) => {
    const cid = hostClubCid(club.id)
    const logo = attachmentCids.has(cid)
      ? `<img src="cid:${cid}" alt="${escapeHtml(club.name)}" width="118" style="display:block;margin:0 auto;height:auto;border:0;max-width:118px;" />`
      : `<p style="margin:0;font-family:Arial,sans-serif;font-size:10px;line-height:1.3;color:#d7dde8;text-align:center;">${escapeHtml(club.shortName)}</p>`
    return `<td align="center" valign="middle" style="padding:4px 6px;width:25%;">${logo}</td>`
  })
  if (cells.length === 0) return ""
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;">
    <tr>
      <td colspan="4" style="padding:0 0 10px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:${GOLD};text-align:center;">
        Host clubs
      </td>
    </tr>
    <tr>${cells.join("")}</tr>
  </table>`
}

function row(label: string, value: string): string {
  return `<tr>
    <td style="padding:8px 0;border-bottom:1px solid ${LINE};font-family:Arial,sans-serif;font-size:13px;color:${SLATE};width:38%;">${escapeHtml(label)}</td>
    <td style="padding:8px 0;border-bottom:1px solid ${LINE};font-family:Arial,sans-serif;font-size:14px;color:${NAVY};">${escapeHtml(value)}</td>
  </tr>`
}

export function buildWelcomeEmail(input: WelcomeEmailInput): WelcomeEmailContent {
  const firstName = welcomeGreetingName(input.fullName)
  const subject = `Welcome to The SOVEREIGN Summit · ${input.reference}`
  const loginUrl = escapeHtml(input.loginUrl)
  const oneTimePassword = escapeHtml(input.oneTimePassword)
  const support = input.supportMailbox?.trim()
  const attachments = welcomeEmailAttachments()
  const attachmentCids = new Set(attachments.map((item) => item.cid).filter((cid): cid is string => Boolean(cid)))
  const hasDistrict = attachmentCids.has("district-logo")
  const hasSummit = attachmentCids.has("summit-logo")
  const hasReign = attachmentCids.has("reign-logo")

  const districtImg = hasDistrict
    ? `<img src="cid:district-logo" alt="Rotaract District 3131" width="120" style="display:block;margin:0 auto;height:auto;border:0;max-width:120px;" />`
    : `<p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:${NAVY};text-align:center;">Rotaract District 3131</p>`

  const reignImg = hasReign
    ? `<img src="cid:reign-logo" alt="REIGN" width="72" style="display:block;height:auto;border:0;max-width:72px;" />`
    : ""

  const hostClubsRow = hostClubsRowHtml(attachmentCids)

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${PAGE_BG};color:${NAVY};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE_BG};">
    <tr><td align="center" style="padding:28px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:${PAPER};border:1px solid ${LINE};">
        <tr>
          <td style="padding:22px 28px 18px;border-bottom:1px solid ${LINE};text-align:center;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="center" style="padding:0 0 14px;">${districtImg}</td>
              </tr>
              <tr>
                <td align="center">${summitLogoHtml(hasSummit)}</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="background:${NAVY};padding:36px 28px;text-align:center;">
            <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:.2em;color:${GOLD};text-transform:uppercase;">The SOVEREIGN Summit</p>
            <h1 style="margin:0;font-family:Georgia,serif;font-weight:500;font-size:34px;line-height:1.2;color:#ffffff;">Welcome</h1>
            <p style="margin:12px 0 0;font-family:Arial,sans-serif;font-size:15px;color:#d7dde8;">Dear ${escapeHtml(firstName)}, your place is confirmed.</p>
          </td>
        </tr>
        <tr>
          <td style="padding:28px;">
            <p style="margin:0 0 18px;font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:${NAVY};">
              Thank you for registering for The SOVEREIGN Summit — District Conference of Rotaract District 3131, 13–14 February 2027.
            </p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
              ${row("Rotary ID", input.reference)}
              ${row("Name", input.fullName)}
              ${row("Email", input.email)}
              ${row("Participant", input.participantRoleLabel)}
              ${row("Club", input.club)}
              ${row("Position", input.designation)}
              ${row("Zone", input.zone)}
              ${row("Slab", input.slabName)}
              ${row("Amount", input.amountLabel)}
            </table>
            <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:18px;color:${NAVY};">Your delegate portal sign-in</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background:#f8f5ef;border:1px solid ${LINE};">
              <tr>
                <td style="padding:16px 18px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${NAVY};">
                  <strong>Sign-in email</strong><br/>${escapeHtml(input.email)}<br/><br/>
                  <strong>One-time password</strong><br/><span style="font-family:Consolas,Monaco,monospace;font-size:16px;letter-spacing:.04em;">${oneTimePassword}</span>
                </td>
              </tr>
            </table>
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
              <tr>
                <td align="center" style="background:${CRANBERRY};">
                  <a href="${loginUrl}" style="display:inline-block;padding:14px 28px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">Open my delegate portal</a>
                </td>
              </tr>
            </table>
            <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:18px;color:${NAVY};">What happens next</p>
            <p style="margin:0 0 18px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${SLATE};">
              Sign in with the email and one-time password above. On your first visit you must choose a new password before the portal opens. Venue and programme details will appear on the website when they are approved — they remain TBA for now.
            </p>
            ${
              support
                ? `<p style="margin:0;font-family:Arial,sans-serif;font-size:13px;color:${SLATE};">Questions? Write to <a href="mailto:${escapeHtml(support)}" style="color:${CRANBERRY};">${escapeHtml(support)}</a>.</p>`
                : ""
            }
          </td>
        </tr>
        <tr>
          <td style="background:${NAVY};padding:22px 28px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="left" valign="middle" width="88">${reignImg}</td>
                <td align="left" valign="middle" style="padding-left:14px;font-family:Arial,sans-serif;font-size:13px;line-height:1.5;color:#d7dde8;">
                  DRR Dr. Karishma Awari · RIY 2026-27 | RID 3131
                </td>
              </tr>
            </table>
            ${hostClubsRow}
          </td>
        </tr>
        <tr>
          <td style="padding:18px 28px;background:${PAGE_BG};border-top:1px solid ${LINE};">
            <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:${SLATE};text-align:center;">
              Rotaract District 3131 · The SOVEREIGN Summit · 13–14 February 2027<br/>
              Host clubs: ${escapeHtml(hostClubs.map((club) => club.shortName).join(", "))}<br/>
              This message was sent to ${escapeHtml(input.email)} because a registration was confirmed for that address.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

  const textLines = [
    `Welcome to The SOVEREIGN Summit`,
    ``,
    `Dear ${firstName}, your place is confirmed.`,
    ``,
    `Rotary ID: ${input.reference}`,
    `Name: ${input.fullName}`,
    `Email: ${input.email}`,
    `Participant: ${input.participantRoleLabel}`,
    `Club: ${input.club}`,
    `Position: ${input.designation}`,
    `Zone: ${input.zone}`,
    `Slab: ${input.slabName}`,
    `Amount: ${input.amountLabel}`,
    ``,
    `Sign in to your delegate portal: ${input.loginUrl}`,
    `Email: ${input.email}`,
    `One-time password: ${input.oneTimePassword}`,
    ``,
    `On your first sign-in you must set a new password before the portal opens. Venue and programme details remain TBA until approved.`,
    support ? `Support: ${support}` : "",
    ``,
    `DRR Dr. Karishma Awari · RIY 2026-27 | RID 3131`,
    `Host clubs: ${hostClubs.map((club) => club.name).join("; ")}`,
    `Rotaract District 3131 · The SOVEREIGN Summit · 13–14 February 2027`,
  ].filter((line) => line !== undefined)

  return { subject, html, text: textLines.join("\n"), attachments }
}
