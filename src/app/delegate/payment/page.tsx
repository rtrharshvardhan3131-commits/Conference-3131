import {
  DelegateCard,
  DelegateKicker,
  DelegateLead,
  DelegateTitle,
} from "@/components/delegate/page-chrome"
import { formatInrFromPaise } from "@/domain/money"
import { createServerSupabase } from "@/lib/supabase/server"
import { requireActor } from "@/server/session"

export const instant = false

export default async function DelegatePaymentPage() {
  const actor = await requireActor()
  const supabase = await createServerSupabase()
  const { data: registration } = await supabase
    .from("registrations")
    .select("id, reference, amount_paise, status")
    .eq("user_id", actor.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!registration) {
    return (
      <section>
        <DelegateKicker>Payment</DelegateKicker>
        <DelegateTitle>No payment record</DelegateTitle>
        <DelegateLead>No payment record is linked to this account yet.</DelegateLead>
      </section>
    )
  }

  const { data: payments } = await supabase
    .from("payments")
    .select("provider, amount_paise, status, reconciliation_status, provider_payment_id, created_at")
    .eq("registration_id", registration.id)
    .order("created_at", { ascending: false })

  return (
    <section>
      <DelegateKicker>Payment</DelegateKicker>
      <DelegateTitle>Payment</DelegateTitle>
      <DelegateLead>
        {registration.reference} · {formatInrFromPaise(registration.amount_paise)} ·{" "}
        {registration.status.replaceAll("_", " ")}
      </DelegateLead>

      <DelegateCard className="mt-8 max-w-3xl">
        {registration.status === "payment_failed" ? (
          <p className="text-slate">
            Finance has not confirmed this payment. A replacement screenshot cannot be uploaded from this page yet.
            Write through the contact form and include your reference {registration.reference}.
          </p>
        ) : (
          <p className="text-slate">
            A screenshot does not confirm the registration. This page changes only after finance records the review.
          </p>
        )}
      </DelegateCard>

      <ul className="mt-6 grid max-w-3xl gap-3">
        {(payments ?? []).map((payment) => (
          <li key={payment.created_at} className="delegate-card px-5 py-4">
            <p className="font-medium text-navy">
              {payment.provider} · {formatInrFromPaise(payment.amount_paise)}
            </p>
            <p className="mt-1 text-sm text-slate">
              {payment.status.replaceAll("_", " ")} · {payment.reconciliation_status.replaceAll("_", " ")}
            </p>
            {payment.provider_payment_id ? (
              <p className="mt-2 break-all text-sm text-slate">Provider reference {payment.provider_payment_id}</p>
            ) : null}
          </li>
        ))}
        {(payments ?? []).length === 0 ? (
          <li className="text-slate">No payment attempts have been recorded yet.</li>
        ) : null}
      </ul>
    </section>
  )
}
