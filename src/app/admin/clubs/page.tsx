import { Suspense } from "react"
import { DateRangeBar } from "@/components/admin/date-range-bar"
import { AdminBreakdownList, AdminPageHeader, AdminStatGrid } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { isSupabaseConfigured } from "@/lib/env"
import { countByClub, loadInsightRegistrations, parseInsightRange } from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function ClubsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  await requirePermission("view_registrations")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Clubs" />
  const range = parseInsightRange(await searchParams)
  const { rows } = await loadInsightRegistrations(range)
  const counts = countByClub(rows)
  return (
    <section>
      <AdminPageHeader title="Clubs" summary="Club-wise registration volume for the selected dates, highest first." />
      <Suspense fallback={null}>
        <DateRangeBar from={range.from} to={range.to} />
      </Suspense>
      <AdminStatGrid
        stats={[
          { label: "Registrations", value: String(rows.length) },
          { label: "Clubs", value: String(counts.length) },
          { label: "Confirmed", value: String(rows.filter((row) => row.status === "confirmed").length) },
          { label: "Pending", value: String(rows.filter((row) => row.status === "pending_payment" || row.status === "payment_submitted").length) },
        ]}
      />
      <AdminBreakdownList rows={counts} />
    </section>
  )
}
