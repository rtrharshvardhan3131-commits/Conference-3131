import { Suspense } from "react"
import { DateRangeBar } from "@/components/admin/date-range-bar"
import { AdminPageHeader, AdminPeopleTable, AdminStatGrid } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { isSupabaseConfigured } from "@/lib/env"
import { documentGaps, loadInsightRegistrations, parseInsightRange } from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  await requirePermission("view_registrations")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Documents" />
  const range = parseInsightRange(await searchParams)
  const { rows } = await loadInsightRegistrations(range)
  const gaps = documentGaps(rows)
  return (
    <section>
      <AdminPageHeader
        title="Documents"
        summary="Registrations missing a government ID, photograph, or payment screenshot in the selected range."
      />
      <Suspense fallback={null}>
        <DateRangeBar from={range.from} to={range.to} />
      </Suspense>
      <AdminStatGrid
        stats={[
          { label: "Missing something", value: String(gaps.length) },
          { label: "No government ID", value: String(rows.filter((row) => !row.governmentIdOnFile).length) },
          { label: "No photograph", value: String(rows.filter((row) => !row.photographOnFile).length) },
          { label: "No payment proof", value: String(rows.filter((row) => !row.paymentProofOnFile).length) },
        ]}
      />
      <AdminPeopleTable
        rows={gaps}
        empty="Every registration in this range has the expected documents on file."
        extra={(row) =>
          [
            row.governmentIdOnFile ? null : "ID",
            row.photographOnFile ? null : "Photo",
            row.paymentProofOnFile ? null : "Proof",
          ]
            .filter(Boolean)
            .join(" · ") || "—"
        }
      />
    </section>
  )
}
