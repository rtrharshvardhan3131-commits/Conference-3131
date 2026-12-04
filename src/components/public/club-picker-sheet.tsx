"use client"

import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import { ROTARACT_CLUBS } from "@/domain/clubs"

function subscribe() {
  return () => {}
}

export function ClubPickerSheet({
  value,
  onChange,
  error,
}: {
  value: string
  onChange: (club: string) => void
  error?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const mounted = useSyncExternalStore(subscribe, () => true, () => false)
  const titleId = useId()
  const clubs = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = [...ROTARACT_CLUBS, "Other"]
    if (!needle) return list
    return list.filter((club) => club.toLowerCase().includes(needle))
  }, [query])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  const sheet = (
    <div className="fixed inset-0 z-[90] flex h-[100dvh] max-h-[100dvh] flex-col justify-end bg-navy/70" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="min-h-12 flex-1" aria-label="Close club picker" onClick={() => setOpen(false)} />
      <div className="flex max-h-[85dvh] flex-col border-t border-[rgb(198_163_107_/_.35)] bg-panel text-ivory">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <p id={titleId} className="text-base font-semibold">
            Choose your club
          </p>
          <button type="button" className="inline-flex min-h-12 min-w-12 items-center justify-center border border-[rgb(198_163_107_/_.45)] px-3 text-sm font-semibold" onClick={() => setOpen(false)}>
            Done
          </button>
        </div>
        <div className="px-4 pb-2">
          <label className="grid gap-2 text-sm font-medium text-ivory">
            Search
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
              className="min-h-12 border border-[rgb(198_163_107_/_.35)] bg-navy px-3 text-base text-ivory"
              placeholder="Type a club name"
            />
          </label>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {clubs.map((club) => {
            const selected = club === value
            return (
              <li key={club}>
                <button
                  type="button"
                  className={`flex min-h-12 w-full items-center px-3 text-left text-base ${
                    selected ? "bg-cranberry text-white" : "text-ivory"
                  }`}
                  onClick={() => {
                    onChange(club)
                    setOpen(false)
                    setQuery("")
                  }}
                >
                  {club}
                </button>
              </li>
            )
          })}
          {clubs.length === 0 ? <li className="px-3 py-4 text-sm text-ivory/80">No clubs match that search.</li> : null}
        </ul>
      </div>
    </div>
  )

  return (
    <div>
      <input type="hidden" name="club" value={value} />
      <button
        type="button"
        className="flex min-h-12 w-full items-center justify-between border border-[rgb(198_163_107_/_.35)] bg-navy px-3 text-left text-base text-ivory"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={value ? "text-ivory" : "text-ivory/55"}>{value || "Select your Rotaract club"}</span>
        <span aria-hidden="true" className="text-gold">
          ⌄
        </span>
      </button>
      {error ? <p className="mt-1.5 text-sm text-cranberry-bright">{error}</p> : null}
      {open && mounted ? createPortal(sheet, document.body) : null}
    </div>
  )
}
