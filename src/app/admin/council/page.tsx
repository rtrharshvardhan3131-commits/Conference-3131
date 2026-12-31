import { Suspense } from "react"
import { DateRangeBar } from "@/components/admin/date-range-bar"
import { AdminPageHeader, AdminPeopleTable, AdminStatGrid } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { isSupabaseConfigured } from "@/lib/env"
import { firstSlabCouncilRows } from "@/domain/first-slab-monitor"
import { councilRows, loadInsightRegistrations, parseInsightRange } from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function CouncilPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  await requirePermission("view_registrations")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Council" />
  const range = parseInsightRange(await searchParams)
  const { rows } = await loadInsightRegistrations(range)
  const council = councilRows(rows)
  const firstSlabCouncil = firstSlabCouncilRows(rows)
  return (
    <section>
      <AdminPageHeader
        title="Council"
        summary="Council-member registrations in the selected date range, newest first. First Slab council seats are counted separately for the release monitor."
      />
      <Suspense fallback={null}>
        <DateRangeBar from={range.from} to={range.to} />
      </Suspense>
      <AdminStatGrid
        stats={[
          { label: "Council members", value: String(council.length) },
          { label: "First Slab council", value: String(firstSlabCouncil.length) },
          { label: "Confirmed", value: String(council.filter((row) => row.status === "confirmed").length) },
          { label: "Pending", value: String(council.filter((row) => row.status === "pending_payment" || row.status === "payment_submitted").length) },
          { label: "Positions set", value: String(council.filter((row) => row.councilPosition).length) },
        ]}
      />
      <AdminPeopleTable
        rows={council}
        empty="No council registrations in this range."
        extra={(row) => row.councilPosition || "Position not set"}
      />
    </section>
  )
}
