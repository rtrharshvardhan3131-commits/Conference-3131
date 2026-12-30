import { Suspense } from "react"
import { DateRangeBar } from "@/components/admin/date-range-bar"
import { AdminBreakdownList, AdminPageHeader, AdminStatGrid } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { isSupabaseConfigured } from "@/lib/env"
import { countByZone, loadInsightRegistrations, parseInsightRange } from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function ZonesPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  await requirePermission("view_registrations")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Zones" />
  const range = parseInsightRange(await searchParams)
  const { rows } = await loadInsightRegistrations(range)
  const counts = countByZone(rows)
  return (
    <section>
      <AdminPageHeader title="Zones" summary="Zone distribution for registrations created in the selected range." />
      <Suspense fallback={null}>
        <DateRangeBar from={range.from} to={range.to} />
      </Suspense>
      <AdminStatGrid
        stats={[
          { label: "Registrations", value: String(rows.length) },
          { label: "Zones represented", value: String(counts.filter((row) => row.key !== "no-zone").length) },
          { label: "Confirmed", value: String(rows.filter((row) => row.status === "confirmed").length) },
          { label: "No zone", value: String(counts.find((row) => row.key === "no-zone")?.total ?? 0) },
        ]}
      />
      <AdminBreakdownList rows={counts} />
    </section>
  )
}
