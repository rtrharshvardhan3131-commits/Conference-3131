import { AdminNotice } from "@/components/admin/admin-notice"
import { RegistrationRows, statusLabel } from "@/components/admin/registration-table"
import { filterMonitor, loadMonitor } from "@/server/registration-monitor"
import { hasPermission } from "@/domain/permissions"
import { requirePermission } from "@/server/session"

export const instant = false

const statuses = ["pending_payment", "confirmed", "payment_failed", "cancelled", "refund_pending", "refunded"]

export default async function RegistrationsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; notice?: string }> }) {
  const actor = await requirePermission("view_registrations")
  const canVerify = hasPermission(actor.roles, "reconcile_payments")
  const params = await searchParams
  const query = (params.q ?? "").replace(/[%_,]/g, "").trim()
  const snapshot = await loadMonitor()
  const rows = filterMonitor(snapshot.rows, query, params.status ?? "")
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Registration monitor</p>
          <h1 className="mt-3 font-serif text-5xl text-navy">Registrations</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <a className="btn inline-flex" href="/api/admin/exports/registration-desk">Club list (Excel)</a>
          <a className="inline-flex min-h-11 items-center border border-navy px-4 font-semibold" href="/api/admin/exports/registrations">Download CSV</a>
        </div>
      </div>
      <p className="mt-4 max-w-2xl text-sm text-slate">
        {rows.length} of {snapshot.rows.length} records. Open the payment screenshot, then mark verified when finance has checked the transfer.
      </p>
      <AdminNotice notice={params.notice} />
      <form className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem_auto]" method="get">
        <input name="q" defaultValue={params.q} placeholder="Name, email, phone, or Rotary ID" className="min-h-12 w-full border border-line bg-paper px-3 text-base" aria-label="Search registrations" />
        <select name="status" defaultValue={params.status ?? ""} className="min-h-12 w-full border border-line bg-paper px-3 text-base" aria-label="Status">
          <option value="">All statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>{statusLabel(status)}</option>
          ))}
        </select>
        <button className="btn min-h-12">Filter</button>
      </form>
      <div className="mt-6">
        <RegistrationRows rows={rows} canVerify={canVerify} />
      </div>
    </section>
  )
}
