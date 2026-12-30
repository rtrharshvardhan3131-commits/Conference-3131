import Link from "next/link"
import { Suspense } from "react"
import { DateRangeBar } from "@/components/admin/date-range-bar"
import { AdminPageHeader, AdminStatGrid } from "@/components/admin/insight-ui"
import { OfflineDesk } from "@/components/admin/offline-desk"
import { OPENING_SLAB_QUANTITY_LIMIT } from "@/domain/registration-offer"
import { isSupabaseConfigured } from "@/lib/env"
import { alertItems, loadInsightRegistrations, parseInsightRange } from "@/server/registration-insights"
import { requirePermission } from "@/server/session"

export const instant = false

export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  await requirePermission("view_registrations")
  if (!isSupabaseConfigured()) return <OfflineDesk title="Alerts" />
  const range = parseInsightRange(await searchParams)
  const { rows } = await loadInsightRegistrations(range)
  const alerts = alertItems(rows, OPENING_SLAB_QUANTITY_LIMIT)
  return (
    <section>
      <AdminPageHeader
        title="Alerts"
        summary="Operational warnings derived from the live registration set for the selected dates."
      />
      <Suspense fallback={null}>
        <DateRangeBar from={range.from} to={range.to} />
      </Suspense>
      <AdminStatGrid
        stats={[
          { label: "Open alerts", value: String(alerts.length) },
          { label: "Registrations in view", value: String(rows.length) },
          { label: "Warnings", value: String(alerts.filter((item) => item.tone === "warn").length) },
          { label: "Notices", value: String(alerts.filter((item) => item.tone === "info").length) },
        ]}
      />
      <div className="mt-8 grid gap-4">
        {alerts.map((alert) => (
          <article
            key={alert.id}
            className={`admin-card px-5 py-5 ${alert.tone === "warn" ? "border-cranberry/40" : ""}`}
          >
            <p className="text-xs tracking-[0.14em] text-cranberry uppercase">{alert.tone === "warn" ? "Warning" : "Notice"}</p>
            <h2 className="mt-2 font-serif text-2xl text-navy">{alert.title}</h2>
            <p className="mt-2 text-sm text-slate">{alert.detail}</p>
            {alert.href ? (
              <Link href={alert.href} className="mt-4 inline-flex min-h-11 items-center underline decoration-gold underline-offset-4">
                Open related desk
              </Link>
            ) : null}
          </article>
        ))}
        {alerts.length === 0 ? <p className="text-slate">No alerts for this date range.</p> : null}
      </div>
    </section>
  )
}
