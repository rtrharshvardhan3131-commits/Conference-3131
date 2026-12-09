import Link from "next/link"
import { formatInrFromPaise } from "@/domain/money"
import { appUrl, isSupabaseConfigured } from "@/lib/env"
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

  const content = buildWelcomeEmail({
    fullName: "Aarav Sharma",
    email: "delegate@example.com",
    reference: "TSS-2027-0042",
    participantRoleLabel: "Rotaractor",
    club: "Rotaract Club of Aundh Smartcity",
    designation: "President",
    zone: "Zone 2",
    slabName: "Early Bird",
    amountLabel: formatInrFromPaise(149900),
    loginUrl: `${appUrl().replace(/\/$/, "")}/login`,
    oneTimePassword: "SampleOtP9",
    hostClubName: settings?.host_club_name,
    hostClubLogoUrl: settings?.host_club_logo_url,
    supportMailbox: settings?.support_mailbox,
  })

  return (
    <section className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate">
            <Link href="/admin/communications" className="underline decoration-navy/40 underline-offset-4">
              Communications
            </Link>
            {" / "}
            Welcome preview
          </p>
          <h1 className="mt-2 font-serif text-4xl text-navy">Welcome email</h1>
          <p className="mt-2 text-sm text-slate">Subject: {content.subject}</p>
        </div>
      </div>
      <iframe
        title="Welcome email preview"
        srcDoc={content.html}
        className="min-h-[920px] w-full border border-line bg-white"
      />
      <pre className="overflow-x-auto border border-line bg-paper p-4 text-xs whitespace-pre-wrap text-slate">{content.text}</pre>
    </section>
  )
}
