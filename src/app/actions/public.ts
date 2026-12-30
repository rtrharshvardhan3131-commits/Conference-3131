"use server"

import { headers } from "next/headers"
import { ZodError } from "zod"
import { matchDistrictMembers, normalizeRotaryId, type DistrictMemberLookup } from "@/domain/district-members"
import { contactSchema, interestSchema, sponsorshipSchema } from "@/domain/schemas"
import { isSupabaseConfigured } from "@/lib/env"
import { createAdminClient } from "@/lib/supabase/admin"
import { sendEnquiryStaffNotice } from "@/server/email"
import { setRegistrationAccess } from "@/server/access-cookie"
import { checkoutErrorMessage, previewRegistrationCoupon, startCheckout, type CheckoutStart } from "@/server/checkout"
import { readPhotographUpload, readRegistrationUpload } from "@/server/registration-documents"
import {
  beginRegistrationCheckout,
  claimRegistrationAccess,
  leaveRegistrationCheckout,
  type RegistrationAccessSnapshot,
} from "@/server/registration-access"
import { getActor } from "@/server/session"
import { getCachedPublicSite } from "@/server/content"
import { logServerError, publicError } from "@/server/errors"

export type ActionState = { ok: boolean; message: string }

async function limit(action: string, subject: string, max = 5) {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc("consume_rate_limit", {
    p_action: action,
    p_subject: subject,
    p_limit: max,
    p_window_seconds: 600,
  })
  if (error || data !== true) throw new Error("APP:rate_limited")
}

function clientAddress(headerStore: Headers) {
  return headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
}

export async function submitEnquiry(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    if (!isSupabaseConfigured()) return { ok: false, message: publicError("APP:unconfigured") }
    // Honeypot: bots that fill the hidden field get a fake success and no mail leaves the district account.
    if (String(formData.get("companyWebsite") ?? "").trim()) {
      return { ok: true, message: "Thank you. Your message has been received." }
    }
    const parsed = contactSchema.parse({
      name: formData.get("name"),
      email: formData.get("email"),
      subject: formData.get("subject"),
      message: formData.get("message"),
      companyWebsite: "",
    })
    const headerStore = await headers()
    // Rate-limit by IP only so rotated fake emails cannot bypass the window.
    await limit("contact", clientAddress(headerStore), 3)
    const admin = createAdminClient()
    const { error } = await admin.from("support_enquiries").insert({
      kind: "contact",
      name: parsed.name,
      email: parsed.email,
      subject: parsed.subject,
      message: parsed.message,
    })
    if (error) {
      logServerError("contact_insert", error)
      return { ok: false, message: "The message could not be saved. Please try again." }
    }
    const { data: settings } = await admin
      .from("event_settings")
      .select("support_mailbox, public_email")
      .eq("id", 1)
      .maybeSingle()
    const mailbox = (settings?.support_mailbox || settings?.public_email || "").trim()
    if (mailbox && mailbox.toLowerCase() !== parsed.email.toLowerCase()) {
      await sendEnquiryStaffNotice({
        mailbox,
        name: parsed.name,
        email: parsed.email,
        subject: parsed.subject,
        message: parsed.message,
      })
    }
    return { ok: true, message: "Thank you. Your message has been received." }
  } catch (error) {
    if (error instanceof ZodError) return { ok: false, message: error.issues[0]?.message ?? "Check the form and try again." }
    return { ok: false, message: checkoutErrorMessage(error) }
  }
}

export async function submitSponsorship(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    if (!isSupabaseConfigured()) return { ok: false, message: publicError("APP:unconfigured") }
    if (String(formData.get("companyWebsite") ?? "").trim()) {
      return { ok: true, message: "Thank you. The enquiry has been received." }
    }
    const parsed = sponsorshipSchema.parse({
      organisation: formData.get("organisation"),
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      message: formData.get("message"),
      companyWebsite: "",
    })
    const headerStore = await headers()
    await limit("sponsorship", clientAddress(headerStore), 3)
    const admin = createAdminClient()
    const { error } = await admin.from("support_enquiries").insert({
      kind: "sponsorship",
      name: parsed.name,
      email: parsed.email,
      phone: parsed.phone,
      organisation: parsed.organisation,
      subject: "Sponsorship enquiry",
      message: parsed.message,
    })
    if (error) return { ok: false, message: "The enquiry could not be saved. Please try again." }
    return { ok: true, message: "Thank you. The sponsorship enquiry has been received." }
  } catch (error) {
    if (error instanceof ZodError) return { ok: false, message: error.issues[0]?.message ?? "Check the form and try again." }
    return { ok: false, message: checkoutErrorMessage(error) }
  }
}

export async function previewCoupon(input: { code: string; slabId: string; councilMember: boolean }): Promise<{ ok: true; offer: { code: string; name: string; amountPaise: number; discountPaise: number } } | { ok: false; message: string }> {
  try {
    const headerStore = await headers()
    if (isSupabaseConfigured()) await limit("coupon", clientAddress(headerStore), 12)
    const offer = await previewRegistrationCoupon(input)
    if (!offer) return { ok: false, message: "That code is not an open offer." }
    return { ok: true, offer }
  } catch (error) {
    return { ok: false, message: checkoutErrorMessage(error) }
  }
}

async function liveCheckoutSettings() {
  const site = await getCachedPublicSite()
  // Field requirements and policy version must be live — cached site content can lag admin changes.
  if (!isSupabaseConfigured()) {
    return {
      requirements: site.event.fieldRequirements,
      policyVersion: site.event.policyVersion,
    }
  }
  const admin = createAdminClient()
  const { data } = await admin
    .from("event_settings")
    .select("field_requirements, policy_version")
    .eq("id", 1)
    .maybeSingle()
  const source =
    data?.field_requirements && typeof data.field_requirements === "object"
      ? (data.field_requirements as Record<string, unknown>)
      : {}
  return {
    requirements: {
      designation: source.designation === true,
      districtZone: source.districtZone === true,
      emergencyContact: source.emergencyContact !== false,
      dietary: source.dietary !== false,
      // Accommodation has no Early Bird form field yet; never block checkout on a stale admin flag.
      accommodation: false,
    },
    policyVersion:
      typeof data?.policy_version === "string" && data.policy_version.trim()
        ? data.policy_version.trim()
        : site.event.policyVersion,
  }
}

export async function beginCheckout(formData: FormData): Promise<{ ok: true; data: CheckoutStart } | { ok: false; message: string }> {
  try {
    const headerStore = await headers()
    const rawDetails = formData.get("details")
    const details = typeof rawDetails === "string" ? JSON.parse(rawDetails) as unknown : null
    const modeValue = String(formData.get("mode") ?? "")
    if (modeValue !== "manual") {
      throw new Error("Transfer to the district account and upload the payment screenshot.")
    }
    const mode = "manual" as const
    const { requirements, policyVersion } = await liveCheckoutSettings()
    const actor = await getActor()
    if (isSupabaseConfigured()) {
      const email = details && typeof details === "object" && "email" in details ? String(details.email) : "unknown"
      await limit("register", `${clientAddress(headerStore)}:${email}`)
    }
    const governmentId = await readRegistrationUpload(formData.get("governmentId"), "government ID")
    const photograph = await readPhotographUpload(formData.get("photograph"))
    const proofValue = formData.get("paymentProof")
    const paymentProof = proofValue instanceof File && proofValue.size > 0 ? await readRegistrationUpload(proofValue, "payment screenshot") : null
    if (mode === "manual" && !paymentProof) throw new Error("Upload a payment screenshot before submitting for finance review.")
    const data = await startCheckout({
      details,
      slabId: String(formData.get("slabId") ?? ""),
      consent: {
        terms: formData.get("terms") === "true",
        privacy: formData.get("privacy") === "true",
        refunds: formData.get("refunds") === "true",
        guidelines: formData.get("guidelines") === "true",
      },
      mode,
      manualReference: String(formData.get("manualReference") ?? ""),
      governmentId,
      photograph,
      paymentProof,
      requirements,
      policyVersion,
      userId: actor?.id ?? null,
      couponCode: String(formData.get("couponCode") ?? ""),
      idempotencyKey: String(formData.get("idempotencyKey") ?? "") || undefined,
      accessToken: String(formData.get("accessToken") ?? "") || undefined,
    })
    await setRegistrationAccess(data.registrationId)
    return { ok: true, data }
  } catch (error) {
    if (error instanceof ZodError) return { ok: false, message: error.issues[0]?.message ?? "Check the form and try again." }
    if (error instanceof SyntaxError) return { ok: false, message: "Check the form and try again." }
    logServerError("checkout", error)
    return { ok: false, message: checkoutErrorMessage(error) }
  }
}

export async function requestRegistrationAccess(input: {
  sessionKey: string
  slabId?: string
  heartbeat?: boolean
}): Promise<RegistrationAccessSnapshot> {
  try {
    const key = input.sessionKey?.trim()
    if (!key || !/^[0-9a-f-]{36}$/i.test(key)) {
      return {
        mode: "closed",
        slabId: null,
        slabName: null,
        quantityLimit: null,
        seatsHeld: null,
        remaining: null,
        requiresToken: false,
        accessToken: null,
        expiresAt: null,
        position: null,
        message: "Refresh the page and try again.",
      }
    }
    if (isSupabaseConfigured()) {
      const headerStore = await headers()
      // Queue heartbeats poll every ~2.5s; allow a sustained wait without false "unavailable".
      await limit("register_access", clientAddress(headerStore), 360)
    }
    return await claimRegistrationAccess(key, input.slabId, input.heartbeat === true)
  } catch (error) {
    logServerError("registration_access", error)
    return {
      mode: "closed",
      slabId: null,
      slabName: null,
      quantityLimit: null,
      seatsHeld: null,
      remaining: null,
      requiresToken: false,
      accessToken: null,
      expiresAt: null,
      position: null,
      message: "Registration access could not be checked. Refresh and try again.",
    }
  }
}

export async function startRegistrationCheckout(input: {
  sessionKey: string
  accessToken: string
}): Promise<RegistrationAccessSnapshot> {
  try {
    const key = input.sessionKey?.trim()
    const token = input.accessToken?.trim()
    if (!key || !/^[0-9a-f-]{36}$/i.test(key) || !token || !/^[0-9a-f-]{36}$/i.test(token)) {
      return {
        mode: "queued",
        slabId: null,
        slabName: null,
        quantityLimit: null,
        seatsHeld: null,
        remaining: null,
        requiresToken: true,
        accessToken: null,
        expiresAt: null,
        position: null,
        message: "Refresh the page and try again.",
      }
    }
    if (isSupabaseConfigured()) {
      const headerStore = await headers()
      await limit("register_checkout", clientAddress(headerStore), 20)
    }
    return await beginRegistrationCheckout(key, token)
  } catch (error) {
    logServerError("registration_checkout_begin", error)
    return {
      mode: "queued",
      slabId: null,
      slabName: null,
      quantityLimit: null,
      seatsHeld: null,
      remaining: null,
      requiresToken: true,
      accessToken: null,
      expiresAt: null,
      position: null,
      message: "Your payment hold could not be started. Refresh and try again.",
    }
  }
}

export async function endRegistrationCheckout(input: {
  sessionKey: string
  accessToken: string
}): Promise<RegistrationAccessSnapshot> {
  try {
    const key = input.sessionKey?.trim()
    const token = input.accessToken?.trim()
    if (!key || !/^[0-9a-f-]{36}$/i.test(key) || !token || !/^[0-9a-f-]{36}$/i.test(token)) {
      return {
        mode: "queued",
        slabId: null,
        slabName: null,
        quantityLimit: null,
        seatsHeld: null,
        remaining: null,
        requiresToken: true,
        accessToken: null,
        expiresAt: null,
        position: null,
        message: "Refresh the page and try again.",
      }
    }
    if (isSupabaseConfigured()) {
      const headerStore = await headers()
      await limit("register_checkout", clientAddress(headerStore), 20)
    }
    return await leaveRegistrationCheckout(key, token)
  } catch (error) {
    logServerError("registration_checkout_leave", error)
    return {
      mode: "queued",
      slabId: null,
      slabName: null,
      quantityLimit: null,
      seatsHeld: null,
      remaining: null,
      requiresToken: true,
      accessToken: null,
      expiresAt: null,
      position: null,
      message: "Your form access expired. Refresh and try again.",
    }
  }
}

export async function lookupDistrictMember(rotaryId: string): Promise<DistrictMemberLookup> {
  const id = normalizeRotaryId(rotaryId)
  if (id.length < 6 || id.length > 40 || !/^[A-Za-z0-9-]+$/.test(id)) return { status: "skipped" }
  try {
    if (!isSupabaseConfigured()) return { status: "unavailable" }
    const headerStore = await headers()
    await limit("member_lookup", clientAddress(headerStore), 30)
    const admin = createAdminClient()
    const { data, error } = await admin
      .from("district_members")
      .select("full_name, rotary_id, club, zone")
      .eq("rotary_id", id)
      .limit(5)
    if (error || !data) {
      logServerError("member_lookup", error)
      return { status: "unavailable" }
    }
    return matchDistrictMembers(
      data.map((row) => ({
        fullName: row.full_name,
        rotaryId: row.rotary_id,
        club: row.club,
        zone: row.zone,
      })),
      id,
    )
  } catch (error) {
    logServerError("member_lookup", error)
    return { status: "unavailable" }
  }
}

export async function subscribeInterest(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    if (!isSupabaseConfigured()) return { ok: false, message: publicError("APP:unconfigured") }
    const parsed = interestSchema.parse({
      email: formData.get("email"),
      topic: formData.get("topic"),
      companyWebsite: formData.get("companyWebsite") ?? "",
    })
    if (parsed.companyWebsite) return { ok: true, message: "You're on the list." }
    const headerStore = await headers()
    await limit("interest", `${clientAddress(headerStore)}:${parsed.email}`, 8)
    const admin = createAdminClient()
    const { error } = await admin.from("interest_signups").insert({ email: parsed.email, topic: parsed.topic })
    if (error && error.code !== "23505") {
      logServerError("interest_signup", error)
      return { ok: false, message: "This list is not open yet. Please try again later." }
    }
    return { ok: true, message: error?.code === "23505" ? "You're already on this list." : "You're on the list. We'll write when this is published." }
  } catch (error) {
    if (error instanceof ZodError) return { ok: false, message: error.issues[0]?.message ?? "Enter a valid email address." }
    return { ok: false, message: checkoutErrorMessage(error) }
  }
}
