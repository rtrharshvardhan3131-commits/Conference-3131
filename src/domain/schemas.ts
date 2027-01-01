import { z } from "zod"
import { isDistrictClub } from "@/domain/clubs"
import { isParticipantRole } from "@/domain/participant-role"
import { isDistrictZone } from "@/domain/zones"
import { isCouncilPosition } from "@/domain/council-positions"
import { isDietaryPreference } from "@/domain/dietary"
import { isTshirtSize } from "@/domain/tshirt"
import { isGenderOption } from "@/domain/gender"
import { normalizeRotaryId } from "@/domain/district-members"

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address")

/** Accept +91 / 0 / bare 10-digit Indian mobiles; store as E.164 (+91…). */
export function normalizeIndianMobile(raw: string): string {
  const digits = raw.trim().replace(/[\s()-]/g, "")
  if (/^0[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(1)}`
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`
  if (/^91[6-9]\d{9}$/.test(digits)) return `+${digits}`
  if (/^\+91[6-9]\d{9}$/.test(digits)) return digits
  return digits
}

export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => normalizeIndianMobile(value))
  .refine((value) => /^\+91[6-9]\d{9}$/.test(value), "Enter a valid 10-digit Indian mobile number")

export const registrationDetailsSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the delegate's full name").max(120),
  email: emailSchema,
  confirmEmail: emailSchema,
  phone: phoneSchema,
  participantRole: z.string().refine(isParticipantRole, "Select whether you are a Rotaractor, a Rotarian, or a DRR Designate."),
  rotaryId: z
    .string()
    .trim()
    .transform((value) => normalizeRotaryId(value))
    .pipe(
      z
        .string()
        .min(4, "Enter your Rotary ID.")
        .max(40, "Enter your Rotary ID.")
        .regex(/^[A-Za-z0-9][A-Za-z0-9 -]*$/, "Enter your Rotary ID."),
    ),
  club: z.string().trim().refine(isDistrictClub, "Select a Rotaract club"),
  designation: z.string().trim().min(2, "Enter your club position.").max(120),
  districtZone: z.string().trim().refine(isDistrictZone, "Select a zone."),
  tshirtSize: z.string().refine(isTshirtSize, "Select a T-shirt size."),
  gender: z.string().refine(isGenderOption, "Select a gender option."),
  emergencyContactName: z.string().trim().max(120).optional().default(""),
  emergencyContactPhone: z.string().trim().optional().default(""),
  dietaryPreference: z
    .string()
    .trim()
    .max(80)
    .optional()
    .default("")
    .refine((value) => !value || isDietaryPreference(value), "Select a dietary preference."),
  accommodationPreference: z.string().trim().max(160).optional().default(""),
  councilMember: z.boolean().optional().default(false),
  councilPosition: z.string().trim().max(160).optional().default(""),
}).superRefine((value, context) => {
  if (value.email !== value.confirmEmail) {
    context.addIssue({ code: "custom", message: "Email addresses do not match.", path: ["confirmEmail"] })
  }
  if (value.councilMember && !isCouncilPosition(value.councilPosition)) {
    context.addIssue({ code: "custom", message: "Select your council position.", path: ["councilPosition"] })
  }
  if (value.emergencyContactPhone) {
    const emergency = phoneSchema.safeParse(value.emergencyContactPhone)
    if (!emergency.success) {
      context.addIssue({
        code: "custom",
        message: "Enter a valid emergency contact number.",
        path: ["emergencyContactPhone"],
      })
    } else if (emergency.data === value.phone) {
      context.addIssue({
        code: "custom",
        message: "Use a different number from your own mobile.",
        path: ["emergencyContactPhone"],
      })
    }
  }
})

export type RegistrationDetails = z.input<typeof registrationDetailsSchema>
export type RegistrationDetailsParsed = z.output<typeof registrationDetailsSchema>

export const consentSchema = z.object({
  terms: z.literal(true, { error: "Accept the Terms and Conditions to continue." }),
  privacy: z.literal(true, { error: "Accept the Privacy Policy to continue." }),
  refunds: z.literal(true, { error: "Confirm that registrations cannot be cancelled or refunded." }),
  guidelines: z.literal(true, { error: "Accept the event guidelines to continue." }),
})

export const interestSchema = z.object({
  email: emailSchema,
  topic: z.enum(["speakers", "sponsors", "venue"]),
  companyWebsite: z.string().max(0).optional().default(""),
})

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(4000),
  companyWebsite: z.string().max(0).optional().default(""),
})

export const sponsorshipSchema = z.object({
  organisation: z.string().trim().min(2).max(160),
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  phone: phoneSchema,
  message: z.string().trim().min(10).max(4000),
  companyWebsite: z.string().max(0).optional().default(""),
})

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
})

export function fieldRequirementsMet(
  input: z.infer<typeof registrationDetailsSchema>,
  requirements: {
    designation: boolean
    districtZone: boolean
    emergencyContact: boolean
    dietary: boolean
    accommodation: boolean
  },
): string | null {
  if (!input.designation) return "Enter your club position."
  if (!input.districtZone) return "Select a zone."
  if (requirements.emergencyContact && !input.emergencyContactName) return "Emergency contact name is required."
  if (requirements.emergencyContact) {
    const phone = phoneSchema.safeParse(input.emergencyContactPhone)
    if (!phone.success) return "Enter a valid emergency contact number."
    if (phone.data === input.phone) return "Use a different number from your own mobile."
  }
  if (requirements.dietary && !input.dietaryPreference) return "Dietary preference is required."
  if (requirements.accommodation && !input.accommodationPreference) return "Accommodation preference is required."
  return null
}
