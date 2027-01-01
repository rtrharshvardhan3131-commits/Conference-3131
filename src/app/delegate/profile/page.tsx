import {
  DelegateCard,
  DelegateDl,
  DelegateKicker,
  DelegateLead,
  DelegateTitle,
} from "@/components/delegate/page-chrome"
import { createServerSupabase } from "@/lib/supabase/server"
import { requireActor } from "@/server/session"

export const instant = false

function display(value: string | null | undefined) {
  const text = String(value ?? "").trim()
  return text || "Not recorded"
}

export default async function DelegateProfilePage() {
  const actor = await requireActor()
  const supabase = await createServerSupabase()
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, emergency_contact_name, emergency_contact_phone, dietary_preference")
    .eq("id", actor.id)
    .maybeSingle()
  const { data: registration } = await supabase
    .from("registrations")
    .select(
      "full_name, phone, emergency_contact_name, emergency_contact_phone, dietary_preference, accommodation_preference, email, club, reference",
    )
    .eq("user_id", actor.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  const fullName = registration?.full_name || profile?.full_name || "Delegate"
  const phone = registration?.phone || profile?.phone
  const emergencyName = registration?.emergency_contact_name || profile?.emergency_contact_name
  const emergencyPhone = registration?.emergency_contact_phone || profile?.emergency_contact_phone
  const dietary = registration?.dietary_preference || profile?.dietary_preference
  const accommodation = registration?.accommodation_preference

  return (
    <section>
      <DelegateKicker>Account</DelegateKicker>
      <DelegateTitle>Profile</DelegateTitle>
      <DelegateLead>
        These details come from your registration. They are shown here for reference and cannot be edited in the portal.
        If something needs a correction, send a support request from Registration.
      </DelegateLead>

      <DelegateCard className="mt-8 max-w-2xl">
        <p className="text-xs tracking-[0.16em] text-gold uppercase">Signed in as</p>
        <p className="mt-2 font-serif text-2xl text-navy">{fullName}</p>
        <p className="mt-1 break-all text-sm text-slate">{registration?.email || actor.email}</p>
        {registration?.reference ? (
          <p className="mt-2 text-sm text-slate">Reference {registration.reference}</p>
        ) : null}

        <div className="mt-8">
          <DelegateDl
            rows={[
              ["Mobile", display(phone)],
              ["Emergency contact", display(emergencyName)],
              ["Emergency number", display(emergencyPhone)],
              ["Dietary preference", display(dietary)],
              ["Accommodation preference", display(accommodation)],
              ["Club", display(registration?.club)],
            ]}
          />
        </div>
      </DelegateCard>
    </section>
  )
}
