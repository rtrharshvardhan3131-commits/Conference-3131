import { describe, expect, it } from "vitest"
import { COUNCIL_POSITIONS } from "@/domain/council-positions"
import { toCsv } from "@/domain/csv"
import { deskWorkbook } from "@/domain/desk-workbook"
import { inspectRegistrationDocument, safeDownloadName } from "@/domain/documents"
import { formatInrFromPaise, pricesMatch, rupeesToPaise } from "@/domain/money"
import { clientPaymentReportIsIgnored, decidePaymentConfirmation } from "@/domain/payments"
import { hasPermission } from "@/domain/permissions"
import { applyFailedPayment, applyVerifiedPayment, requestRegistration } from "@/domain/registration-book"
import { ROTARACT_CLUBS } from "@/domain/clubs"
import { fieldRequirementsMet, registrationDetailsSchema } from "@/domain/schemas"
import { quoteCoupon, type StoredCoupon } from "@/domain/coupons"
import { emailMatchesAllowlist, isEarlyBirdIneligible } from "@/domain/eligibility"
import { activeSlabs, currentOpenSlab, firstRegistrationSlab, quoteSlab } from "@/domain/slabs"
import { overlappingSessionIds, sessionTimeValid } from "@/domain/sessions"
import { canTransitionPayment, canTransitionRegistration } from "@/domain/status"
import type { RegistrationSlab } from "@/domain/types"
import { registrationMailLines, registrationMailSubject, REGISTRATION_FROM_ADDRESS } from "@/domain/registration-mail"
import { decideWebhookDelivery } from "@/domain/webhooks"
import { formClubName, matchDistrictMembers } from "@/domain/district-members"

const early: RegistrationSlab = {
  id: "early",
  name: "Early Bird",
  description: "Provisional early registration",
  benefits: ["Delegate registration"],
  pricePaise: 149900,
  startsAt: "2026-10-01T00:00:00+05:30",
  endsAt: null,
  quantityLimit: 2,
  quantitySold: 0,
  status: "published",
  sortOrder: 1,
}

const baseState = { registrations: [], registrationOpen: true, registrationLimit: 2 }

describe("registration documents", () => {
  it("accepts a JPEG, PNG, WEBP, or PDF and rejects anything else", () => {
    expect(inspectRegistrationDocument(Uint8Array.of(0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0))?.extension).toBe("jpg")
    expect(inspectRegistrationDocument(Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0))?.extension).toBe("png")
    const webp = Uint8Array.of(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50)
    expect(inspectRegistrationDocument(webp)?.mime).toBe("image/webp")
    expect(inspectRegistrationDocument(Uint8Array.of(0x25, 0x50, 0x44, 0x46, 0, 0, 0, 0, 0, 0, 0, 0))?.extension).toBe("pdf")
    expect(inspectRegistrationDocument(Uint8Array.of(0x4d, 0x5a, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0))).toBeNull()
  })

  it("keeps the download name free of path characters", () => {
    expect(safeDownloadName("../../id.png", "jpg")).toBe("id.jpg")
    expect(safeDownloadName("", "pdf")).toBe("document.pdf")
  })
})

describe("money", () => {
  it("stores rupees as integer paise", () => {
    expect(rupeesToPaise(2299)).toBe(229900)
    expect(formatInrFromPaise(180000)).toContain("1,800")
    expect(pricesMatch(180000, 180000)).toBe(true)
    expect(pricesMatch(180000, 180001)).toBe(false)
  })
})

describe("coupons", () => {
  const now = new Date("2026-10-15T12:00:00+05:30")
  const offer = (patch: Partial<StoredCoupon> = {}): StoredCoupon => ({
    code: "SUMMIT10",
    name: "Summit 10",
    kind: "percent",
    percent: 10,
    amountPaise: null,
    status: "published",
    startsAt: null,
    endsAt: null,
    quantityLimit: null,
    quantityUsed: 0,
    ...patch,
  })

  it("reduces the slab fee by a published percent or fixed offer", () => {
    expect(quoteCoupon(149900, offer(), now)).toEqual({
      ok: true,
      code: "SUMMIT10",
      name: "Summit 10",
      discountPaise: 14990,
      amountPaise: 134910,
    })
    expect(quoteCoupon(149900, offer({ kind: "amount", percent: null, amountPaise: 50000, name: "Flat 500" }), now)).toMatchObject({
      ok: true,
      discountPaise: 50000,
      amountPaise: 99900,
    })
  })

  it("rejects an offer that is closed, exhausted, or would remove the fee", () => {
    expect(quoteCoupon(149900, offer({ status: "draft" }), now).ok).toBe(false)
    expect(quoteCoupon(149900, offer({ endsAt: "2026-10-01T00:00:00+05:30" }), now).ok).toBe(false)
    expect(quoteCoupon(149900, offer({ startsAt: "2026-11-01T00:00:00+05:30" }), now).ok).toBe(false)
    expect(quoteCoupon(149900, offer({ quantityLimit: 2, quantityUsed: 2 }), now).ok).toBe(false)
    expect(quoteCoupon(149900, offer({ percent: 100 }), now).ok).toBe(false)
    expect(quoteCoupon(149900, offer({ kind: "amount", percent: null, amountPaise: 149900 }), now).ok).toBe(false)
  })
})

describe("slabs", () => {
  const now = new Date("2026-10-14T10:00:00+05:30")

  it("quotes only the database price for an open slab", () => {
    expect(quoteSlab(early, now)).toEqual({ amountPaise: 149900 })
    expect(activeSlabs([early, { ...early, id: "draft", status: "draft" }], now).map((slab) => slab.id)).toEqual(["early"])
    expect(currentOpenSlab([early], now)?.id).toBe("early")
  })

  it("keeps an open-ended Early Bird purchasable after the old end date", () => {
    expect(quoteSlab(early, new Date("2026-12-01T00:00:00+05:30"))).toEqual({ amountPaise: 149900 })
    expect(quoteSlab({ ...early, endsAt: "2026-11-30T23:59:59+05:30" }, new Date("2026-12-01T00:00:00+05:30"))).toEqual({
      error: "slab_unavailable",
    })
    expect(firstRegistrationSlab([
      { ...early, id: "later", sortOrder: 2, pricePaise: 229900 },
      early,
    ])?.id).toBe("early")
    expect(quoteSlab({ ...early, quantitySold: 2 }, now)).toEqual({ error: "slab_unavailable" })
  })
})

describe("registration access mode", () => {
  it("opens freely until three Early Bird places remain, then queues, then closes", async () => {
    const {
      registrationAccessMode,
      seatsRemaining,
      maxConcurrentFormHolds,
      formatCheckoutCountdown,
      REGISTRATION_HOLD_MINUTES,
      REGISTRATION_CHECKOUT_HOLD_MINUTES,
      REGISTRATION_HEARTBEAT_STALE_SECONDS,
    } = await import("@/domain/registration-access")
    expect(registrationAccessMode({ quantityLimit: 25, seatsHeld: 10 })).toBe("open")
    expect(registrationAccessMode({ quantityLimit: 25, seatsHeld: 21 })).toBe("open")
    expect(registrationAccessMode({ quantityLimit: 25, seatsHeld: 22 })).toBe("queue")
    expect(registrationAccessMode({ quantityLimit: 25, seatsHeld: 24 })).toBe("queue")
    expect(registrationAccessMode({ quantityLimit: 25, seatsHeld: 25 })).toBe("full")
    expect(seatsRemaining(25, 22)).toBe(3)
    expect(maxConcurrentFormHolds(3)).toBe(3)
    expect(REGISTRATION_HOLD_MINUTES).toBe(5)
    expect(REGISTRATION_CHECKOUT_HOLD_MINUTES).toBe(10)
    expect(REGISTRATION_HEARTBEAT_STALE_SECONDS).toBe(45)
    expect(formatCheckoutCountdown("2026-12-15T00:10:00.000Z", Date.parse("2026-12-15T00:07:05.000Z"))).toBe("2:55")
    expect(registrationAccessMode({ quantityLimit: null, seatsHeld: 100 })).toBe("open")
  })

  it("switches homepage CTA and Early Bird card when the slab sells out", async () => {
    const { registrationCta, publicSlabCardState } = await import("@/domain/slabs")
    const soldOutAt = new Date("2026-12-15T00:00:00+05:30")
    const openEarly = { ...early, quantityLimit: 25, quantitySold: 24 }
    const fullEarly = { ...early, quantityLimit: 25, quantitySold: 25 }
    expect(registrationCta({ registrationOpen: true, slabs: [openEarly], now: soldOutAt }).accepting).toBe(true)
    expect(registrationCta({ registrationOpen: true, slabs: [openEarly], now: soldOutAt }).label).toBe("Register now")
    expect(registrationCta({ registrationOpen: true, slabs: [fullEarly], now: soldOutAt })).toEqual({
      accepting: false,
      label: "Next slab opening soon",
    })
    expect(publicSlabCardState(openEarly, { registrationOpen: true, now: soldOutAt })).toBe("open")
    expect(publicSlabCardState(fullEarly, { registrationOpen: true, now: soldOutAt })).toBe("closed")
  })
})

describe("opening / DRR registration offer", () => {
  it("routes host clubs and council by manual switch, others until 100, DRR to the designate slab", async () => {
    const { resolveRegistrationOffer } = await import("@/domain/registration-offer")
    const now = new Date("2026-12-29T12:00:00+05:30")
    const opening: RegistrationSlab = {
      id: "opening",
      name: "First Slab",
      description: "First Slab",
      benefits: [],
      pricePaise: 199900,
      startsAt: "2026-12-29T00:00:00+05:30",
      endsAt: "2099-12-31T23:59:59+05:30",
      quantityLimit: 100,
      quantitySold: 10,
      status: "published",
      sortOrder: 10,
    }
    const drr: RegistrationSlab = {
      id: "drr",
      name: "DRR Designate",
      description: "DRR",
      benefits: [],
      pricePaise: 450000,
      startsAt: "2026-12-29T00:00:00+05:30",
      endsAt: "2099-12-31T23:59:59+05:30",
      quantityLimit: null,
      quantitySold: 0,
      status: "published",
      sortOrder: 20,
    }

    const hostOpen = resolveRegistrationOffer({
      slabs: [opening, drr],
      now,
      participantRole: "rotaractor",
      councilMember: false,
      club: "Rotaract Club of Bavdhan Pioneers",
      hostCouncilRegistrationOpen: true,
    })
    expect(hostOpen.ok).toBe(true)
    if (hostOpen.ok) expect(hostOpen.slab.id).toBe("opening")

    const councilClosed = resolveRegistrationOffer({
      slabs: [opening, drr],
      now,
      participantRole: "rotaractor",
      councilMember: true,
      club: "Rotaract Club of Pune Aurora",
      hostCouncilRegistrationOpen: false,
    })
    expect(councilClosed.ok).toBe(false)
    expect(councilClosed.slab?.id).toBe("opening")

    const hostClosed = resolveRegistrationOffer({
      slabs: [opening, drr],
      now,
      participantRole: "rotaractor",
      councilMember: false,
      club: "Rotaract Club of Bavdhan Pioneers",
      hostCouncilRegistrationOpen: false,
    })
    expect(hostClosed.ok).toBe(false)
    expect(hostClosed.slab?.id).toBe("opening")

    const general = resolveRegistrationOffer({
      slabs: [opening, drr],
      now,
      participantRole: "rotaractor",
      councilMember: false,
      club: "Rotaract Club of Pune Aurora",
      hostCouncilRegistrationOpen: false,
    })
    expect(general.ok).toBe(true)
    if (general.ok) expect(general.slab.pricePaise).toBe(199900)

    const designate = resolveRegistrationOffer({
      slabs: [opening, drr],
      now,
      participantRole: "drr_designate",
      councilMember: false,
      club: "Rotaract Club of Pune Aurora",
      hostCouncilRegistrationOpen: false,
    })
    expect(designate.ok).toBe(true)
    if (designate.ok) expect(designate.slab.pricePaise).toBe(450000)

    const full = resolveRegistrationOffer({
      slabs: [{ ...opening, quantitySold: 100 }, drr],
      now,
      participantRole: "rotaractor",
      club: "Rotaract Club of Pune Aurora",
      hostCouncilRegistrationOpen: false,
    })
    expect(full.ok).toBe(false)

    const beforeClose = resolveRegistrationOffer({
      slabs: [opening, drr],
      now: new Date("2027-01-01T19:59:00+05:30"),
      participantRole: "rotaractor",
      councilMember: true,
      club: "Rotaract Club of Pune Aurora",
      hostCouncilRegistrationOpen: true,
      hostCouncilOpensUntil: "2027-01-01T20:00:00+05:30",
    })
    expect(beforeClose.ok).toBe(true)

    const afterClose = resolveRegistrationOffer({
      slabs: [opening, drr],
      now: new Date("2027-01-01T20:00:00+05:30"),
      participantRole: "rotaractor",
      councilMember: true,
      club: "Rotaract Club of Pune Aurora",
      hostCouncilRegistrationOpen: true,
      hostCouncilOpensUntil: "2027-01-01T20:00:00+05:30",
    })
    expect(afterClose.ok).toBe(false)
    if (!afterClose.ok) {
      expect(afterClose.message).toBe("Your registration slab is closed for now. Wait for the next slab.")
    }

    const hostAfterClose = resolveRegistrationOffer({
      slabs: [opening, drr],
      now: new Date("2027-01-01T20:01:00+05:30"),
      participantRole: "rotaractor",
      councilMember: false,
      club: "Rotaract Club of Bavdhan Pioneers",
      hostCouncilRegistrationOpen: true,
      hostCouncilOpensUntil: "2027-01-01T20:00:00+05:30",
    })
    expect(hostAfterClose.ok).toBe(false)

    const generalAfterClose = resolveRegistrationOffer({
      slabs: [opening, drr],
      now: new Date("2027-01-01T20:01:00+05:30"),
      participantRole: "rotaractor",
      councilMember: false,
      club: "Rotaract Club of Pune Aurora",
      hostCouncilRegistrationOpen: true,
      hostCouncilOpensUntil: "2027-01-01T20:00:00+05:30",
    })
    expect(generalAfterClose.ok).toBe(true)

    const drrAfterClose = resolveRegistrationOffer({
      slabs: [opening, drr],
      now: new Date("2027-01-01T20:01:00+05:30"),
      participantRole: "drr_designate",
      councilMember: false,
      club: "Rotaract Club of Bavdhan Pioneers",
      hostCouncilRegistrationOpen: true,
      hostCouncilOpensUntil: "2027-01-01T20:00:00+05:30",
    })
    expect(drrAfterClose.ok).toBe(true)
  })
})

describe("early bird eligibility", () => {
  it("blocks DRR Designates and council members", () => {
    expect(isEarlyBirdIneligible({ participantRole: "rotaractor", councilMember: false })).toBe(false)
    expect(isEarlyBirdIneligible({ participantRole: "rotarian", councilMember: false })).toBe(false)
    expect(isEarlyBirdIneligible({ participantRole: "drr_designate", councilMember: false })).toBe(true)
    expect(isEarlyBirdIneligible({ participantRole: "rotaractor", councilMember: true })).toBe(true)
  })

  it("matches test allowlist emails and domains", () => {
    expect(emailMatchesAllowlist("ada@club.test", "ada@club.test, @rotaract3131.org")).toBe(true)
    expect(emailMatchesAllowlist("ops@rotaract3131.org", "@rotaract3131.org")).toBe(true)
    expect(emailMatchesAllowlist("ops@rotaract3131.org", "rotaract3131.org")).toBe(true)
    expect(emailMatchesAllowlist("other@example.com", "@rotaract3131.org")).toBe(false)
  })
})

describe("registration book", () => {
  const now = new Date("2026-10-14T10:00:00+05:30")

  it("creates a pending registration at the slab price and ignores a client price", () => {
    const result = requestRegistration(baseState, [early], {
      id: "r1",
      email: "Ada@Club.test",
      slabId: "early",
      clientAmountPaise: 100,
      acceptedPolicies: true,
      now,
    })
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.registration.amountPaise).toBe(149900)
  })

  it("blocks duplicates, missing consent, and capacity", () => {
    const first = requestRegistration(baseState, [early], {
      id: "r1",
      email: "ada@club.test",
      slabId: "early",
      acceptedPolicies: true,
      now,
    })
    if (!first.ok) throw new Error(first.code)
    const duplicate = requestRegistration(first.state, [early], {
      id: "r2",
      email: "ada@club.test",
      slabId: "early",
      acceptedPolicies: true,
      now,
    })
    expect(duplicate.ok).toBe(false)
    const second = requestRegistration(first.state, [early], {
      id: "r2",
      email: "b@club.test",
      slabId: "early",
      acceptedPolicies: true,
      now,
    })
    if (!second.ok) throw new Error(second.code)
    const third = requestRegistration(second.state, [early], {
      id: "r3",
      email: "c@club.test",
      slabId: "early",
      acceptedPolicies: true,
      now,
    })
    expect(third).toMatchObject({ ok: false, code: "capacity_reached" })
    expect(
      requestRegistration(baseState, [early], {
        id: "r4",
        email: "d@club.test",
        slabId: "early",
        acceptedPolicies: false,
        now,
      }).ok,
    ).toBe(false)
  })

  it("confirms only a verified matching payment and keeps failures unpaid", () => {
    const created = requestRegistration(baseState, [early], {
      id: "r1",
      email: "ada@club.test",
      slabId: "early",
      acceptedPolicies: true,
      now,
    })
    if (!created.ok) throw new Error("setup")
    expect(applyVerifiedPayment(created.state, "r1", { signatureValid: false, paidPaise: 149900 })).toMatchObject({
      ok: false,
      code: "invalid_signature",
    })
    expect(applyVerifiedPayment(created.state, "r1", { signatureValid: true, paidPaise: 100 })).toMatchObject({
      ok: false,
      code: "amount_mismatch",
    })
    const failed = applyFailedPayment(created.state, "r1")
    expect(failed.registrations[0]?.status).toBe("payment_failed")
    const paid = applyVerifiedPayment(created.state, "r1", { signatureValid: true, paidPaise: 149900 })
    expect(paid.ok).toBe(true)
    if (paid.ok) {
      expect(paid.state.registrations[0]?.status).toBe("confirmed")
      const again = applyVerifiedPayment(paid.state, "r1", { signatureValid: true, paidPaise: 149900 })
      expect(again).toMatchObject({ ok: true, idempotent: true })
    }
    expect(clientPaymentReportIsIgnored()).toBe(true)
  })
})

describe("transitions, permissions, webhooks, csv, and sessions", () => {
  it("enforces registration and payment transitions", () => {
    expect(canTransitionRegistration("pending_payment", "confirmed")).toBe(true)
    expect(canTransitionRegistration("confirmed", "pending_payment")).toBe(false)
    expect(canTransitionPayment("captured", "refund_pending")).toBe(true)
    expect(canTransitionPayment("failed", "captured")).toBe(false)
  })

  it("keeps financial permissions away from content editors", () => {
    expect(hasPermission(["content_editor"], "manage_content")).toBe(true)
    expect(hasPermission(["content_editor"], "view_payments")).toBe(false)
    expect(hasPermission(["registration_admin"], "reconcile_payments")).toBe(false)
    expect(hasPermission(["finance_admin"], "export_finance")).toBe(true)
    expect(hasPermission(["delegate"], "view_registrations")).toBe(false)
  })

  it("processes a webhook once and retries only failures", () => {
    expect(decideWebhookDelivery(null)).toBe("process")
    expect(decideWebhookDelivery({ processingStatus: "processed" })).toBe("skip")
    expect(decideWebhookDelivery({ processingStatus: "processing" })).toBe("skip")
    expect(decideWebhookDelivery({ processingStatus: "failed" })).toBe("retry")
  })

  it("neutralises spreadsheet formulas", () => {
    expect(toCsv(["name"], [["=cmd"], ["Ada"]])).toContain("'=cmd")
    expect(deskWorkbook([{
      reference: "SS-1",
      fullName: "=cmd",
      phone: "9876543210",
      club: "Rotaract Club of Aundh",
      zone: "Zone 1",
      status: "confirmed",
      slabName: "Early Bird",
      checkedInAt: null,
      rotaryId: "10000000",
      tshirtSize: "M",
      participantRole: "rotaractor",
    }])).toContain("'=cmd")
  })

  it("groups the registration desk workbook by club", () => {
    const workbook = deskWorkbook([
      { reference: "B", fullName: "Bea", phone: "9876543210", club: "Rotaract Club of Baner", zone: "Zone 2", status: "pending_payment", slabName: "Early Bird", checkedInAt: null, rotaryId: "2", tshirtSize: "S", participantRole: "rotaractor" },
      { reference: "A", fullName: "Ada", phone: "9876543211", club: "Rotaract Club of Aundh", zone: "Zone 1", status: "confirmed", slabName: "Early Bird", checkedInAt: "2027-02-13T04:00:00Z", rotaryId: "1", tshirtSize: "M", participantRole: "rotaractor" },
    ])
    const aundh = workbook.indexOf("Rotaract Club of Aundh")
    const baner = workbook.indexOf("Rotaract Club of Baner")
    expect(aundh).toBeGreaterThan(-1)
    expect(aundh).toBeLessThan(baner)
    expect(workbook).toContain("1 registered · 1 confirmed")
    expect(workbook).toContain("Checked in")
  })

  it("flags overlapping sessions in the same room", () => {
    expect(sessionTimeValid("09:00", "10:00")).toBe(true)
    expect(
      overlappingSessionIds([
        { id: "a", sessionDate: "2027-02-13", startsAt: "09:00", endsAt: "10:00", location: "Hall" },
        { id: "b", sessionDate: "2027-02-13", startsAt: "09:30", endsAt: "11:00", location: "Hall" },
        { id: "c", sessionDate: "2027-02-13", startsAt: "09:30", endsAt: "11:00", location: "Lawn" },
      ]),
    ).toEqual(["a", "b"])
  })

  it("requires configured mandatory fields", () => {
    const parsed = registrationDetailsSchema.parse({
      fullName: "Ada Lovelace",
      email: "Ada@Example.com",
      confirmEmail: "Ada@Example.com",
      phone: "+91 98765 43210",
      participantRole: "rotaractor",
      club: "Rotaract Club of Bavdhan Pioneers",
      designation: "President",
      districtZone: "Zone 1",
      rotaryId: "RID3131",
      tshirtSize: "M",
    })
    expect(parsed.email).toBe("ada@example.com")
    expect(parsed.phone).toBe("+919876543210")
    expect(registrationDetailsSchema.safeParse({ ...parsed, confirmEmail: "other@example.com" }).success).toBe(false)
    expect(
      registrationDetailsSchema.safeParse({
        ...parsed,
        emergencyContactPhone: "9876543210",
      }).success,
    ).toBe(false)
    expect(
      registrationDetailsSchema.safeParse({
        ...parsed,
        emergencyContactPhone: "9988776655",
      }).success,
    ).toBe(true)
    expect(ROTARACT_CLUBS).toHaveLength(103)
    expect(registrationDetailsSchema.safeParse({ ...parsed, club: "Another club" }).success).toBe(false)
    expect(registrationDetailsSchema.safeParse({ ...parsed, participantRole: "guest" }).success).toBe(false)
    expect(registrationDetailsSchema.safeParse({ ...parsed, participantRole: "drr_designate" }).success).toBe(true)
    expect(parsed.participantRole).toBe("rotaractor")
    expect(registrationDetailsSchema.safeParse({ ...parsed, districtZone: "Zone 4" }).success).toBe(true)
    expect(registrationDetailsSchema.safeParse({ ...parsed, districtZone: "North" }).success).toBe(false)
    expect(registrationDetailsSchema.safeParse({ ...parsed, designation: "" }).success).toBe(false)
    expect(registrationDetailsSchema.safeParse({ ...parsed, districtZone: "" }).success).toBe(false)
    expect(registrationDetailsSchema.safeParse({ ...parsed, rotaryId: "12" }).success).toBe(false)
    expect(registrationDetailsSchema.safeParse({ ...parsed, tshirtSize: "Youth" }).success).toBe(false)
    expect(registrationDetailsSchema.safeParse({ ...parsed, councilMember: true, councilPosition: "" }).success).toBe(false)
    expect(COUNCIL_POSITIONS).toHaveLength(43)
    expect(COUNCIL_POSITIONS).toContain("COPS President")
    expect(COUNCIL_POSITIONS).toContain("COPS Secretary")
    expect(COUNCIL_POSITIONS.slice(0, 3)).toEqual([
      "District Rotaract Representative",
      "District Rotaract Representative Elect",
      "Past District Rotaract Representative",
    ])
    expect(registrationDetailsSchema.safeParse({ ...parsed, councilMember: true, councilPosition: "Secretary" }).success).toBe(false)
    expect(registrationDetailsSchema.safeParse({ ...parsed, councilMember: true, councilPosition: "District Treasurer" }).success).toBe(true)
    expect(registrationDetailsSchema.safeParse({ ...parsed, councilMember: true, councilPosition: "COPS President" }).success).toBe(true)
    expect(registrationDetailsSchema.safeParse({ ...parsed, councilMember: true, councilPosition: "COPS Secretary" }).success).toBe(true)
    expect(
      fieldRequirementsMet(parsed, {
        designation: false,
        districtZone: false,
        emergencyContact: true,
        dietary: false,
      }),
    ).toMatch(/Emergency/)
  })

  it("includes the registration details in the participant email", () => {
    const mail = {
      kind: "submitted" as const,
      name: "Asha Rao",
      email: "asha@example.com",
      phone: "9876543210",
      role: "Rotaractor",
      rotaryId: "RID3131",
      tshirtSize: "M",
      club: "Rotaract Club of AIT",
      designation: "President",
      zone: "Zone 1",
      councilMember: true,
      councilPosition: "District Treasurer",
      reference: "RID3131",
      slabName: "Early Bird",
      amountLabel: "₹1,800",
    }
    expect(REGISTRATION_FROM_ADDRESS).toBe("rtr.harshvardhan3131@gmail.com")
    expect(registrationMailSubject(mail)).toBe("Registration received · RID3131")
    const lines = registrationMailLines(mail).join("\n")
    expect(lines).toContain("Rotary ID: RID3131")
    expect(lines).not.toContain("Reference:")
    expect(lines).toContain("T-shirt size: M")
    expect(lines).toContain("Rotaract Club of AIT")
    expect(lines).toContain("District Treasurer")
    expect(lines).toContain("Early Bird")
    expect(lines).toContain("confirmed only after the finance team verifies the payment")
    expect(registrationMailSubject({ ...mail, kind: "confirmed" })).toBe("Registration confirmed · RID3131")
    const withLogin = registrationMailLines({ ...mail, loginUrl: "http://localhost:3000/login" }).join("\n")
    expect(withLogin).toContain("http://localhost:3000/login")
    expect(withLogin).not.toContain("Password:")
    expect(registrationMailLines({ ...mail, kind: "confirmed", loginUrl: "http://localhost:3000/login" }).join("\n")).not.toContain("Password:")
  })

  it("prefills one district member and refuses a shared Rotary ID", () => {
    const rows = [
      { fullName: "Asha Kale", rotaryId: "12345678", club: "Rotaract Club of Roar NIBM", zone: "Zone 2" },
      { fullName: "First", rotaryId: "11835327", club: "Rotaract Club of Khopoli", zone: "Zone 1" },
      { fullName: "Second", rotaryId: "11835327", club: "Rotaract Club of Khopoli", zone: "Zone 1" },
    ]
    expect(formClubName("Rotaract Club of Symbiosis Law Viman Nagar")).toBe("Rotaract Club of Symboisis Law Viman Nagar")
    expect(formClubName("Rotaract Club of Nigdi Pune")).toBe("Rotaract Club of Nigdi-Pune")
    expect(matchDistrictMembers(rows, " 1234 5678 ")).toEqual({
      status: "one",
      fullName: "Asha Kale",
      club: "Rotaract Club of ROAR NIBM",
      zone: "Zone 2",
      participantRole: "rotaractor",
    })
    expect(matchDistrictMembers(rows, "11835327").status).toBe("many")
    expect(matchDistrictMembers(rows, "00000000").status).toBe("none")
    expect(matchDistrictMembers(rows, "12").status).toBe("skipped")
  })

  it("rejects a browser success flag as proof of payment", () => {
    const decision = decidePaymentConfirmation({
      signatureValid: false,
      amountMatches: true,
      alreadyCaptured: false,
      registrationStatus: "pending_payment",
    })
    expect(decision).toEqual({ confirm: false, reason: "invalid_signature" })
  })
})

describe("welcome greeting name", () => {
  it("skips Rtr./PHF prefixes so Dear does not say only Rtr", async () => {
    const { welcomeGreetingName } = await import("@/domain/greeting-name")
    expect(welcomeGreetingName("Rtr. Ashwineeya Raut")).toBe("Ashwineeya")
    expect(welcomeGreetingName("Rtr Raza Shaikh")).toBe("Raza")
    expect(welcomeGreetingName("Rtr.Adhishree")).toBe("Adhishree")
    expect(welcomeGreetingName("Rtr. Dr. Ashlesha Deshpande")).toBe("Ashlesha")
    expect(welcomeGreetingName("PHF Rtr Harshvardhan Kale")).toBe("Harshvardhan")
    expect(welcomeGreetingName("Piyusha Patil")).toBe("Piyusha")
  })
})

describe("public app url for email", () => {
  it("never returns localhost for outbound email links", async () => {
    const prevApp = process.env.NEXT_PUBLIC_APP_URL
    const prevSite = process.env.NEXT_PUBLIC_SITE_URL
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000"
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000"
    const { publicAppUrl, isLocalAppOrigin, PRODUCTION_SITE_URL } = await import("@/lib/env")
    expect(isLocalAppOrigin("http://localhost:3000")).toBe(true)
    expect(publicAppUrl()).toBe(PRODUCTION_SITE_URL)
    expect(publicAppUrl()).toBe("https://rotaractsovereignsummit.org")
    process.env.NEXT_PUBLIC_APP_URL = prevApp
    process.env.NEXT_PUBLIC_SITE_URL = prevSite
  })
})

describe("welcome email variants", () => {
  it("customises subject and copy for DRR Designate registrations", async () => {
    const { buildWelcomeEmail, isDrrWelcomeRecipient } = await import("@/server/email/welcome-template")
    const base = {
      fullName: "Rtr. Ananya Deshmukh",
      email: "ananya@example.com",
      reference: "R7654321",
      club: "Rotaract Club of Example",
      designation: "DRR Designate",
      zone: "Zone 3",
      amountLabel: "₹4,500",
      loginUrl: "https://rotaractsovereignsummit.org/login",
      oneTimePassword: "TempPass1",
    }
    expect(
      isDrrWelcomeRecipient({
        participantRole: "drr_designate",
        participantRoleLabel: "DRR Designate",
        slabName: "DRR Designate",
      }),
    ).toBe(true)
    const drr = buildWelcomeEmail({
      ...base,
      participantRole: "drr_designate",
      participantRoleLabel: "DRR Designate",
      slabName: "DRR Designate",
    })
    expect(drr.subject).toContain("DRR Designate")
    expect(drr.html).toContain("An honour to welcome you")
    expect(drr.html).toContain("District Rotaract Representative Designate")
    expect(drr.html).toContain("https://rotaractsovereignsummit.org/login")
    expect(drr.text).toContain("leadership")

    const standard = buildWelcomeEmail({
      ...base,
      fullName: "Aarav Sharma",
      participantRole: "rotaractor",
      participantRoleLabel: "Rotaractor",
      slabName: "First Slab",
      amountLabel: "₹1,999",
    })
    expect(standard.subject).toBe("Welcome to The SOVEREIGN Summit · R7654321")
    expect(standard.html).toContain("Welcome")
    expect(standard.html).not.toContain("An honour to welcome you")
  })
})

describe("DRR registration mail copy", () => {
  it("uses dedicated subject and opening lines for DRR Designate", async () => {
    const { registrationMailHeadline, registrationMailLines, registrationMailSubject } = await import("@/domain/registration-mail")
    const mail = {
      kind: "submitted" as const,
      name: "Ananya Deshmukh",
      email: "ananya@example.com",
      phone: "9999999999",
      role: "DRR Designate",
      rotaryId: "R7654321",
      tshirtSize: "M",
      club: "Rotaract Club of Example",
      designation: "DRR Designate",
      zone: "Zone 3",
      councilMember: false,
      councilPosition: "",
      reference: "R7654321",
      slabName: "DRR Designate",
      amountLabel: "₹4,500",
    }
    expect(registrationMailSubject(mail)).toBe("DRR Designate registration received · R7654321")
    expect(registrationMailHeadline(mail)).toBe("DRR Designate registration received")
    expect(registrationMailLines(mail).join("\n")).toContain("leadership registration")
    expect(registrationMailSubject({ ...mail, kind: "confirmed" })).toBe("DRR Designate confirmed · R7654321")
  })
})

describe("welcome amount by slab", () => {
  it("resolves Pre Early Bird, Early Bird, and First Slab catalogue fees", async () => {
    const { catalogPricePaiseForSlabName, resolveWelcomeAmountPaise } = await import("@/domain/welcome-amount")
    expect(catalogPricePaiseForSlabName("Pre Early Bird")).toBe(119900)
    expect(catalogPricePaiseForSlabName("Early Bird")).toBe(149900)
    expect(catalogPricePaiseForSlabName("First Slab")).toBe(199900)
    expect(
      resolveWelcomeAmountPaise({
        paymentAmountPaise: 119900,
        registrationAmountPaise: 199900,
        slabName: "Pre Early Bird",
      }),
    ).toBe(119900)
    expect(
      resolveWelcomeAmountPaise({
        paymentAmountPaise: null,
        registrationAmountPaise: null,
        slabName: "Early Bird",
      }),
    ).toBe(149900)
  })
})

describe("first slab monitor", () => {
  it("splits First Slab into council, host clubs, and other registrations with a capacity total", async () => {
    const {
      firstSlabCouncilRows,
      firstSlabHostClubRows,
      firstSlabMonitorSummary,
      firstSlabNormalRows,
    } = await import("@/domain/first-slab-monitor")
    const { HOST_CLUB_NAMES } = await import("@/domain/host-clubs")
    const rows = [
      {
        slabName: "First Slab",
        club: "Rotaract Club of Pune",
        councilMember: false,
        status: "confirmed",
        createdAt: "2026-12-31T10:00:00.000Z",
      },
      {
        slabName: "First Slab",
        club: HOST_CLUB_NAMES[0],
        councilMember: false,
        status: "pending_payment",
        createdAt: "2026-12-31T11:00:00.000Z",
      },
      {
        slabName: "First Slab",
        club: HOST_CLUB_NAMES[1],
        councilMember: true,
        status: "confirmed",
        createdAt: "2026-12-31T12:00:00.000Z",
      },
      {
        slabName: "First Slab",
        club: "Rotaract Club of Nashik",
        councilMember: true,
        status: "payment_submitted",
        createdAt: "2026-12-31T13:00:00.000Z",
      },
      {
        slabName: "Early Bird",
        club: HOST_CLUB_NAMES[0],
        councilMember: false,
        status: "confirmed",
        createdAt: "2026-12-10T10:00:00.000Z",
      },
      {
        slabName: "Opening",
        club: "Rotaract Club of Satara",
        councilMember: false,
        status: "confirmed",
        createdAt: "2026-12-30T10:00:00.000Z",
      },
    ]

    const summary = firstSlabMonitorSummary(rows, 100)
    expect(summary.total.total).toBe(5)
    expect(summary.remaining).toBe(95)
    expect(summary.council.total).toBe(2)
    expect(summary.hostClubs.total).toBe(2)
    expect(summary.normal.total).toBe(2)
    expect(firstSlabCouncilRows(rows)).toHaveLength(2)
    expect(firstSlabHostClubRows(rows)).toHaveLength(2)
    expect(firstSlabNormalRows(rows)).toHaveLength(2)
  })
})
