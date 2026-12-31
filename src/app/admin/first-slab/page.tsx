import Link from "next/link"
import { Suspense } from "react"
import { AdminAutoRefresh } from "@/components/admin/auto-refresh"
import { DateRangeBar } from "@/components/admin/date-range-bar"
import { AdminPageHeader, AdminPeopleTable, AdminStatGrid } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import {
  firstSlabCouncilRows,
  firstSlabHostClubRows,
  firstSlabMonitorSummary,
  firstSlabNormalRows,
  firstSlabRows,
} from "@/domain/first-slab-monitor"
import { isHostClub } from "@/domain/host-clubs"
import { FIRST_SLAB_QUANTITY_LIMIT } from "@/domain/registration-offer"
import { isSupabaseConfigured } from "@/lib/env"
import { loadInsightRegistrations, parseInsightRange } from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function FirstSlabMonitorPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  await requirePermission("view_registrations")
  if (!isSupabaseConfigured()) return <OfflineDesk title="First Slab" />

  const range = parseInsightRange(await searchParams)
  const { rows } = await loadInsightRegistrations(range)
  const summary = firstSlabMonitorSummary(rows, FIRST_SLAB_QUANTITY_LIMIT)
  const firstSlab = firstSlabRows(rows)
  const council = firstSlabCouncilRows(rows)
  const hosts = firstSlabHostClubRows(rows)
  const normal = firstSlabNormalRows(rows)

  return (
    <section>
      <AdminPageHeader
        title="First Slab"
        summary="Release monitor for First Slab: total places used toward the 100 limit, then council, host clubs, and other Rotaractor/Rotarian registrations separately. A host-club council member appears in both people lists; the First Slab total still counts that seat once."
        actions={
          <div className="flex flex-col items-end gap-2">
            <Link href="/admin/slabs" className="admin-btn inline-flex min-h-11 items-center px-4 text-sm">
              Manage slabs
            </Link>
            <AdminAutoRefresh intervalMs={5000} label="Live monitor" />
          </div>
        }
      />
      <Suspense fallback={null}>
        <DateRangeBar from={range.from} to={range.to} />
      </Suspense>

      <AdminStatGrid
        stats={[
          {
            label: "First Slab total",
            value: `${summary.total.total} / ${summary.limit}`,
          },
          { label: "Places left", value: String(summary.remaining) },
          { label: "Confirmed", value: String(summary.total.confirmed) },
          { label: "Awaiting payment", value: String(summary.total.pending) },
        ]}
      />

      <AdminStatGrid
        stats={[
          {
            label: "Council",
            value: `${summary.council.total} · ${summary.council.confirmed} confirmed`,
          },
          {
            label: "Host clubs",
            value: `${summary.hostClubs.total} · ${summary.hostClubs.confirmed} confirmed`,
          },
          {
            label: "Other First Slab",
            value: `${summary.normal.total} · ${summary.normal.confirmed} confirmed`,
          },
        ]}
      />

      <div className="mt-10 grid gap-10">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-3xl text-navy">Council</h2>
            <Link href="/admin/council" className="text-sm font-semibold underline decoration-gold underline-offset-4">
              Open full council desk
            </Link>
          </div>
          <p className="mt-2 text-sm text-slate">First Slab registrations marked as district council members.</p>
          <AdminPeopleTable
            rows={council}
            empty="No First Slab council registrations in this range."
            extra={(row) => row.councilPosition || "Position not set"}
          />
        </div>

        <div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-3xl text-navy">Host clubs</h2>
            <Link href="/admin/host-clubs" className="text-sm font-semibold underline decoration-gold underline-offset-4">
              Open full host-club desk
            </Link>
          </div>
          <p className="mt-2 text-sm text-slate">First Slab registrations from the four published host clubs.</p>
          <AdminPeopleTable rows={hosts} empty="No First Slab host-club registrations in this range." />
        </div>

        <div>
          <h2 className="font-serif text-3xl text-navy">Other First Slab</h2>
          <p className="mt-2 text-sm text-slate">
            Rotaractors and Rotarians on First Slab who are not council members and not from a host club.
          </p>
          <AdminPeopleTable rows={normal} empty="No other First Slab registrations in this range." />
        </div>

        <div>
          <h2 className="font-serif text-3xl text-navy">All First Slab</h2>
          <p className="mt-2 text-sm text-slate">Complete First Slab list for this date range, newest first.</p>
          <AdminPeopleTable
            rows={firstSlab}
            empty="No First Slab registrations in this range."
            extra={(row) => {
              if (row.councilMember) return "Council"
              if (isHostClub(row.club)) return "Host club"
              return "Other"
            }}
          />
        </div>
      </div>
    </section>
  )
}
