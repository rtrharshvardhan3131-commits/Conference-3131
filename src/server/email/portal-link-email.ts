import { welcomeGreetingName } from "@/domain/greeting-name"
import { PRODUCTION_SITE_URL, isLocalAppOrigin, publicAppUrl } from "@/lib/env"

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

export type PortalLinkEmailInput = {
  fullName: string
  email: string
  /** Rotary / registration reference used in the original welcome subject. */
  reference: string
  oneTimePassword: string
  loginUrl?: string
  /** Original welcome Message-ID when known — threads the reply in Gmail. */
  inReplyToMessageId?: string | null
}

export type PortalLinkEmailContent = {
  subject: string
  html: string
  text: string
  loginUrl: string
  /** Same base subject as the welcome mail, with Re: for threading. */
  inReplyToMessageId?: string
  references?: string
}

export function welcomeEmailSubject(reference: string): string {
  return `Welcome to The SOVEREIGN Summit · ${String(reference).trim()}`
}

export function portalLinkReplySubject(reference: string): string {
  return `Re: ${welcomeEmailSubject(reference)}`
}

/** Threaded portal update: live login button + sign-in credentials. */
export function buildPortalLinkEmail(input: PortalLinkEmailInput): PortalLinkEmailContent {
  const firstName = welcomeGreetingName(input.fullName)
  const loginUrl = input.loginUrl ?? `${publicAppUrl()}/login`
  if (isLocalAppOrigin(loginUrl)) {
    throw new Error("portal_link_must_use_public_url")
  }
  const safeLogin = escapeHtml(loginUrl)
  const subject = portalLinkReplySubject(input.reference)
  const inReplyToMessageId = input.inReplyToMessageId?.trim() || undefined
  const references = inReplyToMessageId
  const email = escapeHtml(input.email)
  const oneTimePassword = escapeHtml(input.oneTimePassword)

  const html = `<!doctype html>
<html>
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;background:${PAGE_BG};color:${NAVY};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE_BG};">
    <tr><td align="center" style="padding:28px 12px;">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:${PAPER};border:1px solid ${LINE};">
        <tr>
          <td style="background:${NAVY};padding:28px 24px;text-align:center;">
            <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:.2em;color:${GOLD};text-transform:uppercase;">The SOVEREIGN Summit</p>
            <h1 style="margin:0;font-family:Georgia,serif;font-weight:500;font-size:28px;line-height:1.25;color:#ffffff;">Your portal is live</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 24px;">
            <p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:${NAVY};">
              Dear ${escapeHtml(firstName)},
            </p>
            <p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:${NAVY};">
              The delegate portal is now live and working. Use the sign-in details below, then open the portal with this button.
            </p>
            <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:18px;color:${NAVY};">Your delegate portal sign-in</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background:#f8f5ef;border:1px solid ${LINE};">
              <tr>
                <td style="padding:16px 18px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:${NAVY};">
                  <strong>Sign-in email</strong><br/>${email}<br/><br/>
                  <strong>One-time password</strong><br/><span style="font-family:Consolas,Monaco,monospace;font-size:16px;letter-spacing:.04em;">${oneTimePassword}</span>
                </td>
              </tr>
            </table>
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 8px;">
              <tr>
                <td align="center" style="background:${CRANBERRY};">
                  <a href="${safeLogin}" style="display:inline-block;padding:14px 28px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">Open my delegate portal</a>
                </td>
              </tr>
            </table>
            <p style="margin:18px 0 0;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:${SLATE};text-align:center;">
              ${escapeHtml(loginUrl)}
            </p>
            <p style="margin:18px 0 0;font-family:Arial,sans-serif;font-size:13px;line-height:1.6;color:${SLATE};">
              On your first visit you must choose a new password before the portal opens.
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 24px;background:${PAGE_BG};border-top:1px solid ${LINE};">
            <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:${SLATE};text-align:center;">
              Rotaract District 3131 · The SOVEREIGN Summit<br/>
              ${escapeHtml(PRODUCTION_SITE_URL)}
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

  const text = [
    `Dear ${firstName},`,
    ``,
    `The delegate portal is now live and working.`,
    ``,
    `Sign-in email: ${input.email}`,
    `One-time password: ${input.oneTimePassword}`,
    ``,
    `Open your delegate portal: ${loginUrl}`,
    ``,
    `On your first visit you must choose a new password before the portal opens.`,
    ``,
    `Rotaract District 3131 · The SOVEREIGN Summit`,
  ].join("\n")

  return { subject, html, text, loginUrl, inReplyToMessageId, references }
}
