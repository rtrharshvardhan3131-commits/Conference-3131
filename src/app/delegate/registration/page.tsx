import Image from "next/image"
import QRCode from "qrcode"
import { submitDelegateSupport } from "@/app/actions/delegate"
import {
  DelegateCard,
  DelegateDl,
  DelegateField,
  DelegateKicker,
  DelegateLead,
  DelegateTitle,
} from "@/components/delegate/page-chrome"
import { formatInrFromPaise } from "@/domain/money"
import { createServerSupabase } from "@/lib/supabase/server"
import { requireActor } from "@/server/session"

export const instant = false

export default async function DelegateRegistrationPage() {
  const actor = await requireActor()
  const supabase = await createServerSupabase()
  const { data } = await supabase
    .from("registrations")
    .select("id, reference, full_name, status, slab_name_snapshot, amount_paise, club, checked_in_at")
    .eq("user_id", actor.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!data) {
    return (
      <section>
        <DelegateKicker>Registration</DelegateKicker>
        <DelegateTitle>No registration linked</DelegateTitle>
        <DelegateLead>This login is not linked to a confirmed registration yet.</DelegateLead>
      </section>
    )
  }

  const qr = data.status === "confirmed" ? await QRCode.toDataURL(data.reference, { margin: 1, width: 280 }) : null

  return (
    <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div>
        <DelegateKicker>Registration</DelegateKicker>
        <DelegateTitle>{data.reference}</DelegateTitle>
        <DelegateLead>Your registration record for The SOVEREIGN Summit.</DelegateLead>

        <DelegateCard className="mt-8">
          <DelegateDl
            rows={[
              ["Name", data.full_name],
              ["Club", data.club],
              ["Slab", data.slab_name_snapshot],
              ["Amount", formatInrFromPaise(data.amount_paise)],
              ["Status", data.status.replaceAll("_", " ")],
              ["Checked in", data.checked_in_at ? "Yes" : "Not yet"],
            ]}
          />
        </DelegateCard>

        <DelegateCard className="mt-6">
          <h2 className="font-serif text-2xl text-navy">Need help?</h2>
          <p className="mt-2 text-sm text-slate">Send a support note to the committee. This does not change your registration status.</p>
          <form id="support" action={submitDelegateSupport} className="mt-5 grid gap-4">
            <input type="hidden" name="registration_id" value={data.id} />
            <DelegateField label="Support request">
              <textarea name="message" required minLength={10} rows={5} className="delegate-field min-h-32" />
            </DelegateField>
            <button className="btn inline-flex min-h-12 justify-center">Send to the committee</button>
          </form>
        </DelegateCard>
      </div>

      {qr ? (
        <DelegateCard className="h-fit">
          <p className="text-xs tracking-[0.16em] text-gold uppercase">Check-in</p>
          <h2 className="mt-2 font-serif text-2xl text-navy">Delegate pass</h2>
          <Image
            src={qr}
            alt={`QR code for registration ${data.reference}`}
            width={280}
            height={280}
            unoptimized
            className="mt-4 h-auto w-full max-w-[220px] rounded-lg border border-line bg-paper p-3"
          />
          <p className="mt-3 text-sm text-slate">Show this reference at check-in. The code is not proof of payment by itself.</p>
        </DelegateCard>
      ) : null}
    </section>
  )
}
