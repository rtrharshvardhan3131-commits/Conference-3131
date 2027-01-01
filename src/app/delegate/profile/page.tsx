import { updateDelegateProfile } from "@/app/actions/delegate"
import {
  DelegateCard,
  DelegateField,
  DelegateKicker,
  DelegateLead,
  DelegateTitle,
} from "@/components/delegate/page-chrome"
import { createServerSupabase } from "@/lib/supabase/server"
import { requireActor } from "@/server/session"

export const instant = false

export default async function DelegateProfilePage() {
  const actor = await requireActor()
  const supabase = await createServerSupabase()
  const { data } = await supabase
    .from("profiles")
    .select("full_name, phone, emergency_contact_name, emergency_contact_phone, dietary_preference")
    .eq("id", actor.id)
    .maybeSingle()
  const { data: registration } = await supabase
    .from("registrations")
    .select("accommodation_preference")
    .eq("user_id", actor.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  return (
    <section>
      <DelegateKicker>Account</DelegateKicker>
      <DelegateTitle>Profile</DelegateTitle>
      <DelegateLead>
        Update your contact and stay details here. Paid amounts and payment status stay with the finance record.
      </DelegateLead>

      <DelegateCard className="mt-8 max-w-2xl">
        <p className="text-xs tracking-[0.16em] text-gold uppercase">Signed in as</p>
        <p className="mt-2 font-serif text-2xl text-navy">{data?.full_name || "Delegate"}</p>
        <p className="mt-1 break-all text-sm text-slate">{actor.email}</p>

        <form action={updateDelegateProfile} className="mt-8 grid gap-5">
          <DelegateField label="Mobile">
            <input
              name="phone"
              defaultValue={data?.phone ?? ""}
              className="delegate-field"
              inputMode="tel"
              autoComplete="tel"
            />
          </DelegateField>
          <DelegateField label="Emergency contact">
            <input
              name="emergency_contact_name"
              defaultValue={data?.emergency_contact_name ?? ""}
              className="delegate-field"
              autoComplete="name"
            />
          </DelegateField>
          <DelegateField label="Emergency number">
            <input
              name="emergency_contact_phone"
              defaultValue={data?.emergency_contact_phone ?? ""}
              className="delegate-field"
              inputMode="tel"
            />
          </DelegateField>
          <DelegateField label="Dietary preference">
            <input
              name="dietary_preference"
              defaultValue={data?.dietary_preference ?? ""}
              className="delegate-field"
              placeholder="e.g. Vegetarian"
            />
          </DelegateField>
          <DelegateField label="Accommodation preference">
            <input
              name="accommodation_preference"
              defaultValue={registration?.accommodation_preference ?? ""}
              className="delegate-field"
            />
          </DelegateField>
          <button className="btn mt-2 inline-flex min-h-12 justify-center">Save profile</button>
        </form>
      </DelegateCard>
    </section>
  )
}
