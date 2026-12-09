import { existsSync } from "node:fs"
import path from "node:path"
import { appUrl } from "@/lib/env"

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
  magicLinkUrl: string
  hostClubName?: string | null
  hostClubLogoUrl?: string | null
  supportMailbox?: string | null
}

export type WelcomeEmailContent = {
  subject: string
  html: string
  text: string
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

function absoluteAsset(relativePath: string): string {
  const base = appUrl().replace(/\/$/, "")
  return `${base}${relativePath.startsWith("/") ? relativePath : `/${relativePath}`}`
}

function summitLogoHtml(): string {
  const filePath = path.join(process.cwd(), "public", "email", "summit-logo.png")
  if (existsSync(filePath)) {
    return `<img src="${absoluteAsset("/email/summit-logo.png")}" alt="The SOVEREIGN Summit" width="160" style="display:block;height:auto;border:0;max-width:160px;" />`
  }
  return `<p style="margin:0;font-family:Georgia,serif;font-size:18px;letter-spacing:.12em;color:${NAVY};">THE SOVEREIGN SUMMIT</p>`
}

function hostClubHtml(name?: string | null, logoUrl?: string | null): string {
  const trimmedName = name?.trim()
  const trimmedLogo = logoUrl?.trim()
  if (!trimmedName && !trimmedLogo) return ""
  const logo = trimmedLogo
    ? `<img src="${escapeHtml(trimmedLogo.startsWith("http") ? trimmedLogo : absoluteAsset(trimmedLogo))}" alt="${escapeHtml(trimmedName || "Host club")}" width="72" style="display:block;height:auto;border:0;max-width:72px;margin:0 auto 6px;" />`
    : ""
  const label = trimmedName
    ? `<p style="margin:0;font-family:Arial,sans-serif;font-size:11px;color:${SLATE};text-align:center;">${escapeHtml(trimmedName)}</p>`
    : ""
  return `<td align="right" valign="middle" style="padding-left:12px;">${logo}${label}</td>`
}

function row(label: string, value: string): string {
  return `<tr>
    <td style="padding:8px 0;border-bottom:1px solid ${LINE};font-family:Arial,sans-serif;font-size:13px;color:${SLATE};width:38%;">${escapeHtml(label)}</td>
    <td style="padding:8px 0;border-bottom:1px solid ${LINE};font-family:Arial,sans-serif;font-size:14px;color:${NAVY};">${escapeHtml(value)}</td>
  </tr>`
}

export function buildWelcomeEmail(input: WelcomeEmailInput): WelcomeEmailContent {
  const firstName = input.fullName.trim().split(/\s+/)[0] || "delegate"
  const subject = `Welcome to The SOVEREIGN Summit · ${input.reference}`
  const portalUrl = escapeHtml(input.magicLinkUrl)
  const support = input.supportMailbox?.trim()
  const districtLogo = absoluteAsset("/images/district-3131-logo.png")
  const reignLogo = absoluteAsset("/images/reign-logo.png")
  const host = hostClubHtml(input.hostClubName, input.hostClubLogoUrl)

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${PAGE_BG};color:${NAVY};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE_BG};">
    <tr><td align="center" style="padding:28px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:${PAPER};border:1px solid ${LINE};">
        <tr>
          <td style="padding:20px 28px;border-bottom:1px solid ${LINE};">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="left" valign="middle" width="33%">
                  <img src="${districtLogo}" alt="Rotaract District 3131" width="110" style="display:block;height:auto;border:0;max-width:110px;" />
                </td>
                <td align="center" valign="middle" width="34%">${summitLogoHtml()}</td>
                ${host || `<td width="33%"></td>`}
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
              ${row("Reference", input.reference)}
              ${row("Name", input.fullName)}
              ${row("Email", input.email)}
              ${row("Participant", input.participantRoleLabel)}
              ${row("Club", input.club)}
              ${row("Position", input.designation)}
              ${row("Zone", input.zone)}
              ${row("Slab", input.slabName)}
              ${row("Amount", input.amountLabel)}
            </table>
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
              <tr>
                <td align="center" style="background:${CRANBERRY};">
                  <a href="${portalUrl}" style="display:inline-block;padding:14px 28px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">Open my delegate portal</a>
                </td>
              </tr>
            </table>
            <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:18px;color:${NAVY};">What happens next</p>
            <p style="margin:0 0 18px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${SLATE};">
              Use the button above to open your delegate portal with a secure sign-in link. Venue and programme details will appear on the website when they are approved — they remain TBA for now. Passwords are never sent by email; request a fresh sign-in link from the login page whenever you need one.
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
                <td align="left" valign="middle" width="88">
                  <img src="${reignLogo}" alt="REIGN" width="72" style="display:block;height:auto;border:0;max-width:72px;" />
                </td>
                <td align="left" valign="middle" style="padding-left:14px;font-family:Arial,sans-serif;font-size:13px;line-height:1.5;color:#d7dde8;">
                  DRR Dr. Karishma Awari · RIY 2026-27 | RID 3131
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:18px 28px;background:${PAGE_BG};border-top:1px solid ${LINE};">
            <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:${SLATE};text-align:center;">
              Rotaract District 3131 · The SOVEREIGN Summit · 13–14 February 2027<br/>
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
    `Reference: ${input.reference}`,
    `Name: ${input.fullName}`,
    `Email: ${input.email}`,
    `Participant: ${input.participantRoleLabel}`,
    `Club: ${input.club}`,
    `Position: ${input.designation}`,
    `Zone: ${input.zone}`,
    `Slab: ${input.slabName}`,
    `Amount: ${input.amountLabel}`,
    ``,
    `Open your delegate portal: ${input.magicLinkUrl}`,
    ``,
    `What happens next: Venue and programme details remain TBA until approved. Passwords are never sent by email — request a fresh sign-in link from the login page when you need one.`,
    support ? `Support: ${support}` : "",
    ``,
    `DRR Dr. Karishma Awari · RIY 2026-27 | RID 3131`,
    `Rotaract District 3131 · The SOVEREIGN Summit · 13–14 February 2027`,
  ].filter((line) => line !== undefined)

  return { subject, html, text: textLines.join("\n") }
}
