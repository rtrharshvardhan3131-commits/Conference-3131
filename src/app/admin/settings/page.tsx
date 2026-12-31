import { assignRole, deleteTestRegistrations, saveSettings } from "@/app/actions/admin"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { isEmailConfigured, isPaymentConfigured, isSupabaseConfigured } from "@/lib/env"
import { createAdminClient } from "@/lib/supabase/admin"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function SettingsPage() {
  await requirePermission("manage_settings")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Settings" />
  const admin = createAdminClient()
  const { data: settings } = await admin.from("event_settings").select("*").eq("id", 1).maybeSingle()
  const { data: operations } = await admin.from("event_operations").select("*").eq("id", 1).maybeSingle()
  return (
    <section className="grid gap-10">
      <h1 className="font-serif text-5xl text-navy">Settings</h1>
      <ul className="text-sm text-slate">
        <li>Database: {isSupabaseConfigured() ? "credentials present" : "not configured"}</li>
        <li>Razorpay: {isPaymentConfigured() && process.env.RAZORPAY_WEBHOOK_SECRET ? "key and webhook secret present, not yet certified by a test transaction" : "not fully configured"}</li>
        <li>Email: {isEmailConfigured() ? "provider key present" : "not configured"}</li>
      </ul>
      <form action={saveSettings} className="grid max-w-xl gap-4 p-5 md:p-6">
        <label className="grid gap-2 text-sm font-medium text-navy">Event name
          <input name="event_name" defaultValue={settings?.event_name ?? ""} className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Subtitle
          <input name="subtitle" defaultValue={settings?.subtitle ?? ""} className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Tagline
          <input name="tagline" defaultValue={settings?.tagline ?? ""} className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Public email
          <input name="public_email" type="email" defaultValue={settings?.public_email ?? ""} placeholder="Public email" className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Public phone
          <input name="public_phone" defaultValue={settings?.public_phone ?? ""} placeholder="Public phone" className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Policy version
          <input name="policy_version" defaultValue={settings?.policy_version ?? ""} className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Test email allowlist
          <input name="test_email_allowlist" defaultValue={settings?.test_email_allowlist ?? ""} placeholder="comma-separated emails or domains" className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Early Bird ineligible message
          <textarea name="early_bird_ineligible_message" defaultValue={settings?.early_bird_ineligible_message ?? ""} rows={3} className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Host club name (email)
          <input name="host_club_name" defaultValue={settings?.host_club_name ?? ""} className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Host club logo URL (HTTPS)
          <input name="host_club_logo_url" defaultValue={settings?.host_club_logo_url ?? ""} className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Support mailbox
          <input name="support_mailbox" type="email" defaultValue={settings?.support_mailbox ?? ""} placeholder="Where contact-form notices are sent" className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Payment review note
          <input name="payment_review_note" defaultValue={settings?.payment_review_note ?? ""} placeholder="How long finance confirmation usually takes" className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Speakers target note
          <input name="speakers_target_note" defaultValue={settings?.speakers_target_note ?? ""} placeholder="Optional. Shown beside Notify me." className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Sponsors target note
          <input name="sponsors_target_note" defaultValue={settings?.sponsors_target_note ?? ""} placeholder="Optional. Shown beside Notify me." className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Venue target note
          <input name="venue_target_note" defaultValue={settings?.venue_target_note ?? ""} placeholder="Optional. Shown beside Notify me." className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Registration limit
          <input name="registration_limit" defaultValue={operations?.registration_limit ?? ""} placeholder="Blank for none" className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Internal budget ceiling (rupees)
          <input name="budget_rupees" placeholder="Internal budget ceiling in rupees" className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" name="registration_open" defaultChecked={settings?.registration_open} /> Registration open</label>
        <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" name="emergencyContact" defaultChecked /> Emergency contact required</label>
        <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" name="dietary" defaultChecked /> Dietary preference required</label>
        <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" defaultChecked disabled /> Club position required</label>
        <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" defaultChecked disabled /> Zone required</label>
        <button className="btn">Save settings</button>
      </form>
      <form action={assignRole} className="grid max-w-xl gap-4 p-5 md:p-6">
        <h2 className="font-serif text-3xl text-navy">Assign a role</h2>
        <p className="text-sm text-slate">The person must already have signed up. This is not a public admin registration.</p>
        <label className="grid gap-2 text-sm font-medium text-navy">Email
          <input name="email" type="email" required placeholder="Email" className="border border-line bg-paper px-3 py-3 text-base text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-navy">Role
          <select name="role" className="border border-line bg-paper px-3 py-3 text-base text-ink">
            {["super_admin", "district_admin", "finance_admin", "registration_admin", "content_editor", "delegate"].map((role) => <option key={role}>{role}</option>)}
          </select>
        </label>
        <button className="admin-btn min-h-11 px-5 py-3 font-semibold">Assign role</button>
      </form>
      <form action={deleteTestRegistrations} className="grid max-w-xl gap-4 p-5 md:p-6">
        <h2 className="font-serif text-3xl text-navy">Delete test registrations</h2>
        <p className="text-sm text-slate">
          Removes only rows marked <code>is_test</code>, including related payments and document files. Type DELETE TEST to confirm.
        </p>
        <label className="grid gap-2 text-sm font-medium text-navy">Confirmation
          <input name="confirm" required placeholder="DELETE TEST" className="border border-line bg-paper px-3 py-3 text-base text-ink" autoComplete="off" />
        </label>
        <button className="min-h-11 border border-cranberry px-5 py-3 font-semibold text-cranberry">Delete test registrations</button>
      </form>
    </section>
  )
}
