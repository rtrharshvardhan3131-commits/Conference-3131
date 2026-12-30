import { Suspense } from "react"
import { SearchBar } from "@/components/admin/search-bar"
import { AdminPageHeader, AdminPeopleTable } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { isSupabaseConfigured } from "@/lib/env"
import { loadInsightRegistrations, searchInsightRows } from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  await requirePermission("view_registrations")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Search" />
  const params = await searchParams
  const query = typeof params.q === "string" ? params.q : ""
  const { rows } = await loadInsightRegistrations()
  const matches = searchInsightRows(rows, query)
  return (
    <section>
      <AdminPageHeader
        title="Search"
        summary="Find delegates by name, email, Rotary ID, club, phone, or council position."
      />
      <Suspense fallback={null}>
        <SearchBar initialQuery={query} />
      </Suspense>
      <p className="mt-4 text-sm text-slate">
        {query.trim() ? `${matches.length} match${matches.length === 1 ? "" : "es"}` : "Showing the 50 most recent registrations until you search."}
      </p>
      <AdminPeopleTable
        rows={matches}
        empty="No registrations matched that search."
        extra={(row) => row.rotaryId || row.email}
      />
    </section>
  )
}
