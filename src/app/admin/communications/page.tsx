import Link from "next/link"
import { resendWelcomeEmail, sendCampaign, sendTestWelcomeEmail } from "@/app/actions/admin"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { isEmailConfigured, isSupabaseConfigured } from "@/lib/env"
import { createAdminClient } from "@/lib/supabase/admin"
import { createServerSupabase } from "@/lib/supabase/server"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function CommunicationsPage() {
  await requirePermission("send_communications")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Communications" />
  const supabase = await createServerSupabase()
  const admin = createAdminClient()
  const { count } = await supabase.from("registrations").select("id", { count: "exact", head: true }).eq("status", "confirmed")
  const { data: campaigns } = await supabase
    .from("notification_campaigns")
    .select("title, recipient_count, sent_count, failed_count, created_at")
    .order("created_at", { ascending: false })
    .limit(10)
  const { data: outbox } = await admin
    .from("email_outbox")
    .select("id, registration_id, type, to_email, status, attempts, last_error, sent_at, created_at")
    .order("created_at", { ascending: false })
    .limit(50)

  return (
    <section className="grid gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-5xl text-navy">Communications</h1>
          <p className="mt-3 max-w-2xl text-slate">
            Welcome emails queue when payment confirms. SMTP {isEmailConfigured() ? "is connected" : "is not configured yet"}.
          </p>
        </div>
        <Link href="/admin/communications/preview/welcome" className="border border-navy px-4 py-2 text-sm">
          Preview welcome email
        </Link>
      </div>

      <div className="grid gap-4">
        <h2 className="font-serif text-3xl text-navy">Welcome outbox</h2>
        <form action={sendTestWelcomeEmail} className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">
            Send me a test email
            <input name="to" type="email" placeholder="Your email (optional)" className="border border-line px-3 py-2" />
          </label>
          <button className="border border-navy px-4 py-2 text-sm">Send test welcome</button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-slate">
              <tr>
                <th className="py-3">To</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Error</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {(outbox ?? []).length === 0 ? (
                <tr>
                  <td className="py-4 text-slate" colSpan={6}>
                    No welcome emails queued yet.
                  </td>
                </tr>
              ) : (
                (outbox ?? []).map((row) => (
                  <tr key={row.id} className="border-b border-line align-top">
                    <td className="py-3">
                      <span className="font-medium">{row.to_email}</span>
                      <span className="mt-1 block text-xs text-slate">{row.type}</span>
                    </td>
                    <td>{row.status}</td>
                    <td>{row.attempts}</td>
                    <td className="max-w-xs break-words text-slate">{row.last_error ?? "—"}</td>
                    <td className="whitespace-nowrap text-slate">{new Date(row.created_at).toLocaleString()}</td>
                    <td>
                      <form action={resendWelcomeEmail}>
                        <input type="hidden" name="outbox_id" value={row.id} />
                        <button className="text-sm underline decoration-navy/40 underline-offset-4">Resend</button>
                      </form>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4">
        <h2 className="font-serif text-3xl text-navy">Broadcast</h2>
        <p>Confirmed delegates who would receive this message: {count ?? 0}.</p>
        <form action={sendCampaign} className="grid max-w-xl gap-3">
          <input type="hidden" name="audience" value="confirmed" />
          <input name="title" required placeholder="Subject" className="border border-line px-3 py-3" />
          <textarea name="body" required placeholder="Message" className="border border-line px-3 py-3" />
          <label className="flex gap-3">
            <input type="checkbox" name="confirm" /> I confirm sending to {count ?? 0} confirmed delegates.
          </label>
          <button className="btn">Send</button>
        </form>
        <ul className="text-sm">
          {(campaigns ?? []).map((campaign) => (
            <li key={campaign.created_at}>
              {campaign.title}: {campaign.sent_count} sent, {campaign.failed_count} not sent, of {campaign.recipient_count}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
