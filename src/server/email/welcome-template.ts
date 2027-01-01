import { existsSync } from "node:fs"
import path from "node:path"
import type { Attachment } from "nodemailer/lib/mailer"
import { hostClubs } from "@/content/host-clubs"
import { welcomeGreetingName } from "@/domain/greeting-name"
import { isDrrDesignateSlab } from "@/domain/registration-offer"

export type WelcomeEmailInput = {
  fullName: string
  email: string
  reference: string
  participantRoleLabel: string
  /** Raw participant_role value when known (`drr_designate`, etc.). */
  participantRole?: string | null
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

const PAGE_BG = "#0a101c"
const FRAME = "#1a2438"
const PAPER = "#fbf8f2"
const NAVY = "#0c1424"
const INK = "#18233a"
const CRANBERRY = "#9b1b3a"
const SLATE = "#5c677a"
const LINE = "#e4ddd2"
const GOLD = "#c7a76c"
const GOLD_SOFT = "#e8d7b0"
const IVORY = "#f3eee4"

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

export function isDrrWelcomeRecipient(input: Pick<WelcomeEmailInput, "participantRole" | "slabName" | "participantRoleLabel">): boolean {
  if (input.participantRole === "drr_designate") return true
  if (isDrrDesignateSlab({ name: input.slabName })) return true
  return /drr[\s-]*designate/i.test(input.participantRoleLabel)
}

type WelcomeCopy = {
  subject: string
  eyebrow: string
  headline: string
  greeting: string
  lead: string
  honourNote: string | null
  nextTitle: string
  nextBody: string
}

function welcomeCopy(input: WelcomeEmailInput, firstName: string): WelcomeCopy {
  if (isDrrWelcomeRecipient(input)) {
    return {
      subject: `Welcome, DRR Designate · The SOVEREIGN Summit · ${input.reference}`,
      eyebrow: "DRR Designate · Leadership registration",
      headline: "An honour to welcome you",
      greeting: `Dear ${firstName}, your DRR Designate registration is confirmed.`,
      lead:
        "Thank you for securing your place at The SOVEREIGN Summit — District Conference of Rotaract District 3131, 13–14 February 2027. As a District Rotaract Representative Designate, you join a circle of leaders whose presence shapes the tone of this gathering.",
      honourNote:
        "This confirmation recognises your leadership registration for the summit. Your delegate portal holds your credentials, updates, and the details that will guide you through the conference weekend.",
      nextTitle: "Your leadership portal",
      nextBody:
        "Sign in with the email and one-time password below. On your first visit you must choose a new password before the portal opens. Venue and programme details will appear on the website when they are approved — they remain TBA for now.",
    }
  }

  return {
    subject: `Welcome to The SOVEREIGN Summit · ${input.reference}`,
    eyebrow: "The SOVEREIGN Summit · Confirmed",
    headline: "Welcome",
    greeting: `Dear ${firstName}, your place is confirmed.`,
    lead:
      "Thank you for registering for The SOVEREIGN Summit — District Conference of Rotaract District 3131, 13–14 February 2027. Your registration is complete, and your delegate portal is ready.",
    honourNote: null,
    nextTitle: "What happens next",
    nextBody:
      "Sign in with the email and one-time password below. On your first visit you must choose a new password before the portal opens. Venue and programme details will appear on the website when they are approved — they remain TBA for now.",
  }
}

function summitLogoHtml(hasCid: boolean): string {
  if (hasCid) {
    return `<img src="cid:summit-logo" alt="The SOVEREIGN Summit" width="168" style="display:block;margin:0 auto;height:auto;border:0;max-width:168px;" />`
  }
  return `<p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:20px;letter-spacing:.18em;color:${GOLD_SOFT};text-align:center;">THE SOVEREIGN SUMMIT</p>`
}

function hostClubsRowHtml(attachmentCids: Set<string>): string {
  const cells = hostClubs.map((club) => {
    const cid = hostClubCid(club.id)
    const logo = attachmentCids.has(cid)
      ? `<img src="cid:${cid}" alt="${escapeHtml(club.name)}" width="112" style="display:block;margin:0 auto;height:auto;border:0;max-width:112px;" />`
      : `<p style="margin:0;font-family:Arial,sans-serif;font-size:10px;line-height:1.3;color:#d7dde8;text-align:center;">${escapeHtml(club.shortName)}</p>`
    return `<td align="center" valign="middle" style="padding:6px 4px;width:25%;">${logo}</td>`
  })
  if (cells.length === 0) return ""
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;">
    <tr>
      <td colspan="4" style="padding:0 0 12px;font-family:Arial,sans-serif;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:${GOLD};text-align:center;">
        Host clubs
      </td>
    </tr>
    <tr>${cells.join("")}</tr>
  </table>`
}

function detailRow(label: string, value: string, last = false): string {
  const border = last ? "none" : `1px solid ${LINE}`
  return `<tr>
    <td style="padding:11px 0;border-bottom:${border};font-family:Arial,sans-serif;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:${SLATE};width:34%;vertical-align:top;">${escapeHtml(label)}</td>
    <td style="padding:11px 0;border-bottom:${border};font-family:Georgia,'Times New Roman',serif;font-size:15px;line-height:1.45;color:${INK};">${escapeHtml(value)}</td>
  </tr>`
}

export function buildWelcomeEmail(input: WelcomeEmailInput): WelcomeEmailContent {
  const firstName = welcomeGreetingName(input.fullName)
  const copy = welcomeCopy(input, firstName)
  const drr = isDrrWelcomeRecipient(input)
  const loginUrl = escapeHtml(input.loginUrl)
  const oneTimePassword = escapeHtml(input.oneTimePassword)
  const support = input.supportMailbox?.trim()
  const attachments = welcomeEmailAttachments()
  const attachmentCids = new Set(attachments.map((item) => item.cid).filter((cid): cid is string => Boolean(cid)))
  const hasDistrict = attachmentCids.has("district-logo")
  const hasSummit = attachmentCids.has("summit-logo")
  const hasReign = attachmentCids.has("reign-logo")

  const districtImg = hasDistrict
    ? `<img src="cid:district-logo" alt="Rotaract District 3131" width="108" style="display:block;margin:0 auto;height:auto;border:0;max-width:108px;" />`
    : `<p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:${GOLD_SOFT};text-align:center;">Rotaract District 3131</p>`

  const reignImg = hasReign
    ? `<img src="cid:reign-logo" alt="REIGN" width="70" style="display:block;height:auto;border:0;max-width:70px;" />`
    : ""

  const hostClubsRow = hostClubsRowHtml(attachmentCids)
  const honourBlock = copy.honourNote
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;background:${IVORY};border:1px solid ${LINE};">
        <tr>
          <td style="width:4px;background:${GOLD};font-size:0;line-height:0;">&nbsp;</td>
          <td style="padding:16px 18px;font-family:Georgia,'Times New Roman',serif;font-size:15px;line-height:1.65;color:${INK};font-style:italic;">
            ${escapeHtml(copy.honourNote)}
          </td>
        </tr>
      </table>`
    : ""

  const badge = drr
    ? `<p style="margin:0 0 14px;font-family:Arial,sans-serif;font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:${GOLD};">
        DRR Designate confirmed
      </p>`
    : ""

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(copy.subject)}</title></head>
<body style="margin:0;padding:0;background:${PAGE_BG};color:${INK};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE_BG};">
    <tr><td align="center" style="padding:36px 14px;">
      <table role="presentation" width="620" cellpadding="0" cellspacing="0" style="width:620px;max-width:620px;background:${FRAME};">
        <tr>
          <td style="padding:1px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};">
              <tr>
                <td style="background:${NAVY};padding:28px 32px 22px;text-align:center;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td align="center" style="padding:0 0 16px;">${districtImg}</td>
                    </tr>
                    <tr>
                      <td align="center" style="padding:0 0 18px;">
                        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                          <tr>
                            <td style="width:42px;border-top:1px solid ${GOLD};font-size:0;line-height:0;">&nbsp;</td>
                            <td style="padding:0 12px;font-family:Arial,sans-serif;font-size:10px;letter-spacing:.28em;text-transform:uppercase;color:${GOLD};">Rotaract District 3131</td>
                            <td style="width:42px;border-top:1px solid ${GOLD};font-size:0;line-height:0;">&nbsp;</td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td align="center">${summitLogoHtml(hasSummit)}</td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td style="background:${NAVY};padding:0 32px 28px;text-align:center;">
                  <p style="margin:18px 0 10px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:${GOLD};">${escapeHtml(copy.eyebrow)}</p>
                  <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:500;font-size:38px;line-height:1.15;color:#ffffff;">${escapeHtml(copy.headline)}</h1>
                  <p style="margin:14px 0 0;font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#d5dbe8;">${escapeHtml(copy.greeting)}</p>
                </td>
              </tr>
              <tr>
                <td style="height:3px;background:${GOLD};font-size:0;line-height:0;">&nbsp;</td>
              </tr>
              <tr>
                <td style="padding:34px 32px 28px;">
                  ${badge}
                  <p style="margin:0 0 22px;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;color:${INK};">
                    ${escapeHtml(copy.lead)}
                  </p>
                  ${honourBlock}
                  <p style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:${GOLD};">Registration details</p>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
                    ${detailRow("Rotary ID", input.reference)}
                    ${detailRow("Name", input.fullName)}
                    ${detailRow("Email", input.email)}
                    ${detailRow("Participant", input.participantRoleLabel)}
                    ${detailRow("Club", input.club)}
                    ${detailRow("Position", input.designation)}
                    ${detailRow("Zone", input.zone)}
                    ${detailRow("Slab", input.slabName)}
                    ${detailRow("Amount", input.amountLabel, true)}
                  </table>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;background:${NAVY};">
                    <tr>
                      <td style="padding:22px 22px 8px;">
                        <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:${GOLD};">Delegate portal</p>
                        <p style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:1.25;color:#ffffff;">Your private sign-in</p>
                        <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#9aa6bb;">Sign-in email</p>
                        <p style="margin:0 0 14px;font-family:Arial,sans-serif;font-size:15px;color:#ffffff;">${escapeHtml(input.email)}</p>
                        <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#9aa6bb;">One-time password</p>
                        <p style="margin:0;font-family:Consolas,Monaco,monospace;font-size:18px;letter-spacing:.08em;color:${GOLD_SOFT};">${oneTimePassword}</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:18px 22px 22px;">
                        <table role="presentation" cellpadding="0" cellspacing="0">
                          <tr>
                            <td align="center" style="background:${CRANBERRY};">
                              <a href="${loginUrl}" style="display:inline-block;padding:14px 26px;font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.04em;color:#ffffff;text-decoration:none;">Open my delegate portal</a>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                  <p style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:20px;color:${NAVY};">${escapeHtml(copy.nextTitle)}</p>
                  <p style="margin:0 0 18px;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:${SLATE};">
                    ${escapeHtml(copy.nextBody)}
                  </p>
                  ${
                    support
                      ? `<p style="margin:0;font-family:Arial,sans-serif;font-size:13px;color:${SLATE};">Questions? Write to <a href="mailto:${escapeHtml(support)}" style="color:${CRANBERRY};text-decoration:none;">${escapeHtml(support)}</a>.</p>`
                      : ""
                  }
                </td>
              </tr>
              <tr>
                <td style="background:${NAVY};padding:24px 32px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td align="left" valign="middle" width="86">${reignImg}</td>
                      <td align="left" valign="middle" style="padding-left:14px;font-family:Arial,sans-serif;font-size:13px;line-height:1.55;color:#d7dde8;">
                        DRR Dr. Karishma Awari<br/>
                        <span style="color:${GOLD};">RIY 2026-27 · RID 3131</span>
                      </td>
                    </tr>
                  </table>
                  ${hostClubsRow}
                </td>
              </tr>
              <tr>
                <td style="padding:18px 28px;background:${PAGE_BG};">
                  <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;line-height:1.6;color:#8b93a3;text-align:center;">
                    Rotaract District 3131 · The SOVEREIGN Summit · 13–14 February 2027<br/>
                    Host clubs: ${escapeHtml(hostClubs.map((club) => club.shortName).join(", "))}<br/>
                    Sent to ${escapeHtml(input.email)} because a registration was confirmed for that address.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

  const textLines = [
    copy.subject.replace(` · ${input.reference}`, ""),
    ``,
    copy.greeting,
    ``,
    copy.lead,
    copy.honourNote ? `` : null,
    copy.honourNote,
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
    copy.nextBody,
    support ? `Support: ${support}` : "",
    ``,
    `DRR Dr. Karishma Awari · RIY 2026-27 | RID 3131`,
    `Host clubs: ${hostClubs.map((club) => club.name).join("; ")}`,
    `Rotaract District 3131 · The SOVEREIGN Summit · 13–14 February 2027`,
  ].filter((line): line is string => line !== null && line !== undefined)

  return { subject: copy.subject, html, text: textLines.join("\n"), attachments }
}
