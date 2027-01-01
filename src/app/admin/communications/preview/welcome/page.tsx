import Link from "next/link"
import { formatInrFromPaise } from "@/domain/money"
import { isSupabaseConfigured, publicAppUrl } from "@/lib/env"
import { createAdminClient } from "@/lib/supabase/admin"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { requirePermission } from "@/server/session"
import { buildWelcomeEmail } from "@/server/email/welcome-template"

export const instant = false

export default async function WelcomePreviewPage() {
  await requirePermission("send_communications")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Welcome preview" />

  const admin = createAdminClient()
  const { data: settings } = await admin
    .from("event_settings")
    .select("host_club_name, host_club_logo_url, support_mailbox")
    .eq("id", 1)
    .maybeSingle()

  const shared = {
    email: "delegate@example.com",
    club: "Rotaract Club of Aundh Smartcity",
    designation: "President",
    zone: "Zone 2",
    loginUrl: `${publicAppUrl()}/login`,
    oneTimePassword: "SampleOtP9",
    hostClubName: settings?.host_club_name,
    hostClubLogoUrl: settings?.host_club_logo_url,
    supportMailbox: settings?.support_mailbox,
  }

  const standard = buildWelcomeEmail({
    ...shared,
    fullName: "Aarav Sharma",
    reference: "R1234567",
    participantRole: "rotaractor",
    participantRoleLabel: "Rotaractor",
    slabName: "First Slab",
    amountLabel: formatInrFromPaise(199900),
  })

  const drr = buildWelcomeEmail({
    ...shared,
    fullName: "Rtr. Ananya Deshmukh",
    reference: "R7654321",
    participantRole: "drr_designate",
    participantRoleLabel: "DRR Designate",
    designation: "DRR Designate",
    slabName: "DRR Designate",
    amountLabel: formatInrFromPaise(450000),
  })

  return (
    <section className="grid gap-10">
      <div>
        <p className="text-sm text-slate">
          <Link href="/admin/communications" className="underline decoration-navy/40 underline-offset-4">
            Communications
          </Link>
          {" / "}
          Welcome preview
        </p>
        <h1 className="mt-2 font-serif text-4xl text-navy">Welcome email</h1>
        <p className="mt-2 text-sm text-slate">Standard and DRR Designate variants use the live public portal link.</p>
      </div>

      <div className="grid gap-4">
        <div>
          <h2 className="font-serif text-2xl text-navy">Standard delegate</h2>
          <p className="mt-1 text-sm text-slate">Subject: {standard.subject}</p>
        </div>
        <iframe
          title="Standard welcome email preview"
          srcDoc={standard.html}
          className="min-h-[980px] w-full border border-line bg-white"
        />
      </div>

      <div className="grid gap-4">
        <div>
          <h2 className="font-serif text-2xl text-navy">DRR Designate</h2>
          <p className="mt-1 text-sm text-slate">Subject: {drr.subject}</p>
        </div>
        <iframe
          title="DRR Designate welcome email preview"
          srcDoc={drr.html}
          className="min-h-[980px] w-full border border-line bg-white"
        />
      </div>
    </section>
  )
}
