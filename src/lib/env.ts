/** Canonical public origin for production (WhatsApp share, emails, OG, callbacks). */
export const PRODUCTION_SITE_URL = "https://rotaractsovereignsummit.org"

function read(name: string): string | undefined {
  const value = process.env[name]
  if (!value || value.trim().length === 0) return undefined
  return value.trim()
}

function normalizeOrigin(value: string): string {
  return value.replace(/\/$/, "")
}

/** True for localhost / loopback origins that must never appear in outbound mail. */
export function isLocalAppOrigin(value: string | null | undefined): boolean {
  if (!value) return true
  try {
    const host = new URL(value).hostname.toLowerCase()
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".local")
  } catch {
    return true
  }
}

function defaultPublicOrigin(): string {
  // Prefer the live domain whenever this is a production build or a Vercel production deploy.
  if (process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production") {
    return PRODUCTION_SITE_URL
  }
  return "http://localhost:3000"
}

export function isSupabaseConfigured(): boolean {
  return Boolean(read("NEXT_PUBLIC_SUPABASE_URL") && supabasePublishableKey())
}

export function supabaseUrl(): string {
  const url = read("NEXT_PUBLIC_SUPABASE_URL")
  if (!url) throw new Error("Supabase URL is not configured.")
  return url
}

export function supabasePublishableKey(): string | undefined {
  return read("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") ?? read("NEXT_PUBLIC_SUPABASE_ANON_KEY")
}

export function supabaseSecretKey(): string | undefined {
  return read("SUPABASE_SECRET_KEY") ?? read("SUPABASE_SERVICE_ROLE_KEY")
}

export function isPaymentConfigured(): boolean {
  return Boolean(read("RAZORPAY_KEY_ID") && read("RAZORPAY_KEY_SECRET") && read("NEXT_PUBLIC_RAZORPAY_KEY_ID"))
}

export function siteUrl(): string {
  return normalizeOrigin(read("NEXT_PUBLIC_SITE_URL") ?? read("NEXT_PUBLIC_APP_URL") ?? defaultPublicOrigin())
}

export function smtpHost(): string | undefined {
  return read("SMTP_HOST")
}

export function smtpPort(): number {
  const raw = read("SMTP_PORT")
  const parsed = raw ? Number(raw) : NaN
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 465
}

export function smtpUser(): string | undefined {
  return read("SMTP_USER")
}

export function smtpPass(): string | undefined {
  return read("SMTP_PASS")
}

export function smtpSecure(): boolean {
  const raw = read("SMTP_SECURE")
  if (raw === "false" || raw === "0") return false
  if (raw === "true" || raw === "1") return true
  return smtpPort() === 465
}

export function mailFromAddress(): string | undefined {
  return read("MAIL_FROM_ADDRESS")
}

export function mailFromName(): string {
  return read("MAIL_FROM_NAME") ?? "Rotaract District 3131"
}

export function mailReplyTo(): string | undefined {
  return read("MAIL_REPLY_TO") ?? mailFromAddress()
}

/** @deprecated Trial mail redirect removed — welcome mail always goes to the registration email. */
export function emailTestRecipient(): string | undefined {
  return undefined
}

export function isSmtpConfigured(): boolean {
  return Boolean(smtpHost() && smtpUser() && smtpPass() && mailFromAddress())
}

export function isEmailConfigured(): boolean {
  if (isSmtpConfigured()) return true
  // Legacy Gmail app password only when SMTP is unset.
  return Boolean(read("GMAIL_APP_PASSWORD"))
}

export function gmailAppPassword(): string | undefined {
  return read("GMAIL_APP_PASSWORD")?.replaceAll(" ", "")
}

export function appUrl(): string {
  return normalizeOrigin(read("NEXT_PUBLIC_APP_URL") ?? defaultPublicOrigin())
}

/**
 * Public origin for outbound email / share links.
 * Never returns localhost — local bulk sends must still point at the live site.
 */
export function publicAppUrl(): string {
  const configured = read("NEXT_PUBLIC_APP_URL") ?? read("NEXT_PUBLIC_SITE_URL")
  if (configured && !isLocalAppOrigin(configured)) return normalizeOrigin(configured)
  return PRODUCTION_SITE_URL
}

export function signingSecret(): string | undefined {
  return read("APP_SIGNING_SECRET") ?? supabaseSecretKey()
}
