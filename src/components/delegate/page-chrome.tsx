import type { ReactNode } from "react"

export function DelegateKicker({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">{children}</p>
}

export function DelegateTitle({ children }: { children: ReactNode }) {
  return <h1 className="mt-2 font-serif text-4xl text-navy md:text-5xl">{children}</h1>
}

export function DelegateLead({ children }: { children: ReactNode }) {
  return <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate">{children}</p>
}

export function DelegateCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`delegate-card px-5 py-5 ${className}`.trim()}>{children}</div>
}

export function DelegateField({
  label,
  children,
  hint,
}: {
  label: string
  children: ReactNode
  hint?: string
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-navy">
      <span>{label}</span>
      {children}
      {hint ? <span className="text-xs font-normal text-slate">{hint}</span> : null}
    </label>
  )
}

export function DelegateDl({
  rows,
}: {
  rows: Array<[string, ReactNode]>
}) {
  return (
    <dl className="divide-y divide-line border-y border-line">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 py-4 md:grid-cols-[11rem_1fr]">
          <dt className="text-sm text-slate">{label}</dt>
          <dd className="min-w-0 break-words font-medium text-navy">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
