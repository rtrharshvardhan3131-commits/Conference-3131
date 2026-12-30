import Link from "next/link"
import { Suspense } from "react"
import { DateRangeBar } from "@/components/admin/date-range-bar"
import { AdminPageHeader, AdminStatGrid } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { statusLabel } from "@/components/admin/registration-table"
import { isSupabaseConfigured } from "@/lib/env"
import { duplicateGroups, loadInsightRegistrations, parseInsightRange } from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function DuplicatesPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  await requirePermission("view_registrations")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Duplicates" />
  const range = parseInsightRange(await searchParams)
  const { rows } = await loadInsightRegistrations(range)
  const groups = duplicateGroups(rows)
  return (
    <section>
      <AdminPageHeader
        title="Duplicates"
        summary="Shared emails, Rotary IDs, or phone numbers inside the selected date range. Review before finance confirms."
      />
      <Suspense fallback={null}>
        <DateRangeBar from={range.from} to={range.to} />
      </Suspense>
      <AdminStatGrid
        stats={[
          { label: "Duplicate groups", value: String(groups.length) },
          { label: "Email overlaps", value: String(groups.filter((group) => group.kind === "email").length) },
          { label: "Rotary ID overlaps", value: String(groups.filter((group) => group.kind === "rotary").length) },
          { label: "Phone overlaps", value: String(groups.filter((group) => group.kind === "phone").length) },
        ]}
      />
      <div className="mt-8 grid gap-4">
        {groups.map((group) => (
          <article key={`${group.kind}-${group.value}`} className="admin-card px-5 py-5">
            <p className="text-xs tracking-[0.14em] text-cranberry uppercase">{group.kind}</p>
            <h2 className="mt-2 font-serif text-2xl text-navy">{group.value}</h2>
            <ul className="mt-4 divide-y divide-line">
              {group.members.map((member) => (
                <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <Link href={`/admin/registrations/${member.id}`} className="font-semibold underline decoration-gold underline-offset-4">
                    {member.fullName}
                  </Link>
                  <span className="text-slate">
                    {statusLabel(member.status)} · {member.createdAt.slice(0, 10)}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
        {groups.length === 0 ? <p className="text-slate">No duplicate groups in this range.</p> : null}
      </div>
    </section>
  )
}
