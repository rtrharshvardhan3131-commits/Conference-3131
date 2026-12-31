import { Suspense } from "react"
import { DateRangeBar } from "@/components/admin/date-range-bar"
import { AdminPageHeader, AdminPeopleTable, AdminStatGrid } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { firstSlabHostClubRows } from "@/domain/first-slab-monitor"
import { HOST_CLUB_NAMES } from "@/domain/host-clubs"
import { isSupabaseConfigured } from "@/lib/env"
import { hostClubRows, loadInsightRegistrations, parseInsightRange } from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function HostClubsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  await requirePermission("view_registrations")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Host clubs" />
  const range = parseInsightRange(await searchParams)
  const { rows } = await loadInsightRegistrations(range)
  const hosts = hostClubRows(rows)
  const firstSlabHosts = firstSlabHostClubRows(rows)
  return (
    <section>
      <AdminPageHeader
        title="Host clubs"
        summary={`Delegates from the ${HOST_CLUB_NAMES.length} published host clubs, filtered by registration date. First Slab host seats are counted separately for the release monitor.`}
      />
      <Suspense fallback={null}>
        <DateRangeBar from={range.from} to={range.to} />
      </Suspense>
      <AdminStatGrid
        stats={[
          { label: "Host-club registrations", value: String(hosts.length) },
          { label: "First Slab hosts", value: String(firstSlabHosts.length) },
          { label: "Confirmed", value: String(hosts.filter((row) => row.status === "confirmed").length) },
          { label: "Pending", value: String(hosts.filter((row) => row.status === "pending_payment" || row.status === "payment_submitted").length) },
          { label: "Host clubs listed", value: String(HOST_CLUB_NAMES.length) },
        ]}
      />
      <AdminPeopleTable rows={hosts} empty="No host-club registrations in this range." />
    </section>
  )
}
