import Link from "next/link"
import type { CountRow, InsightRegistration } from "@/server/registration-insights"
import { statusLabel } from "@/components/admin/registration-table"

export function AdminPageHeader({
  eyebrow = "Committee desk",
  title,
  summary,
  actions,
}: {
  eyebrow?: string
  title: string
  summary?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 font-serif text-4xl text-navy md:text-5xl">{title}</h1>
        {summary ? <p className="mt-3 max-w-2xl text-sm text-slate">{summary}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  )
}

export function AdminStatGrid({
  stats,
}: {
  stats: { label: string; value: string }[]
}) {
  return (
    <dl className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="admin-card flex min-h-28 flex-col justify-between px-5 py-5">
          <dt className="text-[0.68rem] tracking-[0.16em] text-cranberry uppercase">{stat.label}</dt>
          <dd className="mt-3 font-serif text-3xl text-navy md:text-4xl">{stat.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function AdminBreakdownList({
  rows,
  empty = "No registrations in this date range.",
}: {
  rows: CountRow[]
  empty?: string
}) {
  const max = Math.max(1, ...rows.map((row) => row.total))
  if (rows.length === 0) {
    return <p className="mt-6 text-slate">{empty}</p>
  }
  return (
    <ul className="mt-6 grid gap-4">
      {rows.map((row) => (
        <li key={row.key} className="admin-card px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="font-semibold text-ink">{row.label}</span>
            <span className="text-slate">
              {row.total} total · {row.confirmed} confirmed · {row.pending} pending
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-ivory">
            <div className="h-full rounded-full bg-gold" style={{ width: `${(row.total / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function AdminPeopleTable({
  rows,
  empty = "No matching registrations.",
  extra,
}: {
  rows: InsightRegistration[]
  empty?: string
  extra?: (row: InsightRegistration) => React.ReactNode
}) {
  if (rows.length === 0) {
    return <p className="mt-6 text-slate">{empty}</p>
  }
  return (
    <div className="mt-6 overflow-x-auto admin-card">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-line text-slate">
          <tr>
            <th className="px-4 py-3">Delegate</th>
            <th className="px-4 py-3">Club / zone</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Registered</th>
            {extra ? <th className="px-4 py-3">Detail</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line/70 align-top last:border-b-0">
              <td className="px-4 py-3">
                <Link href={`/admin/registrations/${row.id}`} className="font-semibold underline decoration-gold underline-offset-4">
                  {row.fullName}
                </Link>
                <span className="mt-1 block text-slate">{row.reference}</span>
              </td>
              <td className="px-4 py-3">
                <span className="block">{row.club || "—"}</span>
                <span className="mt-1 block text-slate">{row.districtZone || "No zone"}</span>
              </td>
              <td className="px-4 py-3">{statusLabel(row.status)}</td>
              <td className="px-4 py-3 text-slate">{row.createdAt.slice(0, 10)}</td>
              {extra ? <td className="px-4 py-3">{extra(row)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
