import { Suspense } from "react"
import { DateRangeBar } from "@/components/admin/date-range-bar"
import { AdminBreakdownList, AdminPageHeader, AdminStatGrid } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { isSupabaseConfigured } from "@/lib/env"
import { countByTshirt, loadInsightRegistrations, parseInsightRange } from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function TshirtsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  await requirePermission("view_registrations")
  if (!isSupabaseConfigured()) return <OfflineDesk title="T-shirts" />
  const range = parseInsightRange(await searchParams)
  const { rows } = await loadInsightRegistrations(range)
  const counts = countByTshirt(rows)
  return (
    <section>
      <AdminPageHeader
        title="T-shirts"
        summary="Size counts from live registrations in the selected date range, sorted by volume."
      />
      <Suspense fallback={null}>
        <DateRangeBar from={range.from} to={range.to} />
      </Suspense>
      <AdminStatGrid
        stats={[
          { label: "Registrations", value: String(rows.length) },
          { label: "Sizes used", value: String(counts.filter((row) => row.key !== "unset").length) },
          { label: "Not set", value: String(counts.find((row) => row.key === "unset")?.total ?? 0) },
          { label: "Confirmed", value: String(rows.filter((row) => row.status === "confirmed").length) },
        ]}
      />
      <AdminBreakdownList rows={counts} />
    </section>
  )
}
