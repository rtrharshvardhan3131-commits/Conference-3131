"use client"

import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useState, useTransition } from "react"

export function DateRangeBar({
  from,
  to,
  note = "Counts use registration created date.",
}: {
  from: string | null
  to: string | null
  note?: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()
  const [localFrom, setLocalFrom] = useState(from ?? "")
  const [localTo, setLocalTo] = useState(to ?? "")

  function apply(nextFrom: string, nextTo: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (nextFrom) params.set("from", nextFrom)
    else params.delete("from")
    if (nextTo) params.set("to", nextTo)
    else params.delete("to")
    const query = params.toString()
    startTransition(() => {
      router.push(query ? `${pathname}?${query}` : pathname)
    })
  }

  return (
    <form
      className="admin-toolbar flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        apply(localFrom, localTo)
      }}
    >
      <label className="grid gap-1 text-xs tracking-[0.12em] text-slate uppercase">
        From
        <input
          type="date"
          value={localFrom}
          onChange={(event) => setLocalFrom(event.target.value)}
          className="min-h-11 border border-line bg-paper px-3 text-sm text-ink"
        />
      </label>
      <label className="grid gap-1 text-xs tracking-[0.12em] text-slate uppercase">
        To
        <input
          type="date"
          value={localTo}
          onChange={(event) => setLocalTo(event.target.value)}
          className="min-h-11 border border-line bg-paper px-3 text-sm text-ink"
        />
      </label>
      <button type="submit" disabled={pending} className="admin-btn min-h-11 px-4 text-sm font-semibold">
        {pending ? "Updating…" : "Apply dates"}
      </button>
      {from || to ? (
        <button
          type="button"
          className="min-h-11 px-3 text-sm underline decoration-gold underline-offset-4"
          onClick={() => {
            setLocalFrom("")
            setLocalTo("")
            apply("", "")
          }}
        >
          Clear
        </button>
      ) : null}
      <p className="w-full text-sm text-slate">{note}</p>
    </form>
  )
}
