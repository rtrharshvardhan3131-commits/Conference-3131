"use client"

import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useState, useTransition } from "react"

export function SearchBar({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [query, setQuery] = useState(initialQuery)
  const [pending, startTransition] = useTransition()

  return (
    <form
      className="admin-toolbar flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const params = new URLSearchParams(searchParams.toString())
        if (query.trim()) params.set("q", query.trim())
        else params.delete("q")
        const next = params.toString()
        startTransition(() => {
          router.push(next ? `${pathname}?${next}` : pathname)
        })
      }}
    >
      <label className="grid min-w-[16rem] flex-1 gap-1 text-xs tracking-[0.12em] text-slate uppercase">
        Search delegates
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Name, email, Rotary ID, club, phone"
          className="min-h-11 border border-line bg-paper px-3 text-sm text-ink"
        />
      </label>
      <button type="submit" disabled={pending} className="admin-btn min-h-11 px-4 text-sm font-semibold">
        {pending ? "Searching…" : "Search"}
      </button>
    </form>
  )
}
