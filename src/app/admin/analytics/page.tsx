import { Suspense } from "react"
import { DateRangeBar } from "@/components/admin/date-range-bar"
import { AdminBreakdownList, AdminPageHeader, AdminStatGrid } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { formatInrFromPaise } from "@/domain/money"
import { isSupabaseConfigured } from "@/lib/env"
import {
  countByDay,
  countByGender,
  countByRole,
  countBySlab,
  loadInsightRegistrations,
  parseInsightRange,
} from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  await requirePermission("view_reports")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Registration analytics" />
  const params = await searchParams
  const range = parseInsightRange(params)
  const { rows, collectedPaise } = await loadInsightRegistrations(range)
  const byDay = countByDay(rows)
  const confirmed = rows.filter((row) => row.status === "confirmed").length
  const pending = rows.filter((row) => row.status === "pending_payment" || row.status === "payment_submitted").length
  return (
    <section>
      <AdminPageHeader
        title="Registration analytics"
        summary="Live totals from the registration table, filtered by created date. Sorted newest day first."
      />
      <Suspense fallback={null}>
        <DateRangeBar from={range.from} to={range.to} />
      </Suspense>
      <AdminStatGrid
        stats={[
          { label: "Registrations", value: String(rows.length) },
          { label: "Confirmed", value: String(confirmed) },
          { label: "Awaiting payment", value: String(pending) },
          { label: "Verified collections", value: formatInrFromPaise(collectedPaise) },
        ]}
      />
      <div className="mt-10 grid gap-8 xl:grid-cols-2">
        <div>
          <h2 className="font-serif text-3xl text-navy">By day</h2>
          <ul className="mt-6 grid gap-3">
            {byDay.map((day) => (
              <li key={day.day} className="admin-card flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className="font-semibold">{day.day}</span>
                <span className="text-slate">{day.total} total · {day.confirmed} confirmed</span>
              </li>
            ))}
            {byDay.length === 0 ? <li className="text-slate">No registrations in this range.</li> : null}
          </ul>
        </div>
        <div>
          <h2 className="font-serif text-3xl text-navy">By slab</h2>
          <AdminBreakdownList rows={countBySlab(rows)} />
        </div>
        <div>
          <h2 className="font-serif text-3xl text-navy">By role</h2>
          <AdminBreakdownList rows={countByRole(rows)} />
        </div>
        <div>
          <h2 className="font-serif text-3xl text-navy">By gender</h2>
          <AdminBreakdownList rows={countByGender(rows)} />
        </div>
      </div>
    </section>
  )
}
