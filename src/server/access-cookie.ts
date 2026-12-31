import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { signingSecret } from "@/lib/env"

const COOKIE = "ss_registration"

function signPayload(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url")
}

function verifySignedToken(token: string, secret: string): string | null {
  const parts = token.split(".")
  if (parts.length !== 3) return null
  const [registrationId, expires, signature] = parts
  if (!registrationId || !expires || !signature || Number(expires) < Date.now()) return null
  const expected = signPayload(`${registrationId}.${expires}`, secret)
  const left = Buffer.from(signature)
  const right = Buffer.from(expected)
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null
  return registrationId
}

/** Signed receipt for confirmation redirects when the access cookie is missing. */
export function createRegistrationReceipt(registrationId: string, ttlMs = 24 * 60 * 60 * 1000): string | null {
  const secret = signingSecret()
  if (!secret) return null
  const expires = Date.now() + ttlMs
  const payload = `${registrationId}.${expires}`
  return `${payload}.${signPayload(payload, secret)}`
}

export function readRegistrationReceipt(token: string | null | undefined): string | null {
  const secret = signingSecret()
  if (!secret || !token) return null
  return verifySignedToken(token.trim(), secret)
}

export async function setRegistrationAccess(registrationId: string) {
  const secret = signingSecret()
  if (!secret) return
  const expires = Date.now() + 30 * 24 * 60 * 60 * 1000
  const payload = `${registrationId}.${expires}`
  const signature = signPayload(payload, secret)
  const store = await cookies()
  store.set(COOKIE, `${payload}.${signature}`, {
    httpOnly: true,
    sameSite: "lax",
    // Always Secure in production deploys so mobile browsers keep the cookie on HTTPS.
    secure: process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  })
}

export async function readRegistrationAccess(): Promise<string | null> {
  const secret = signingSecret()
  if (!secret) return null
  const value = (await cookies()).get(COOKIE)?.value
  if (!value) return null
  return verifySignedToken(value, secret)
}
