"use client"

import { useId, useRef, useState, type KeyboardEvent } from "react"
import type { PublicSession } from "@/domain/public-site"
import { formatLongDate } from "@/lib/format"

export function AgendaBoard({ dates, sessions }: { dates: string[]; sessions: PublicSession[] }) {
  const [active, setActive] = useState(dates[0] ?? "")
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const panelId = useId()
  const day = sessions.filter((session) => session.sessionDate === active)

  function selectDate(date: string, index: number) {
    setActive(date)
    tabRefs.current[index]?.focus()
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (dates.length < 2) return
    let next = index
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % dates.length
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + dates.length) % dates.length
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = dates.length - 1
    else return
    event.preventDefault()
    selectDate(dates[next]!, next)
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Conference days">
        {dates.map((date, index) => {
          const selected = active === date
          return (
            <button
              key={date}
              ref={(node) => {
                tabRefs.current[index] = node
              }}
              type="button"
              role="tab"
              id={`${panelId}-tab-${index}`}
              aria-controls={`${panelId}-panel`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              className={`min-h-11 border px-4 text-base font-semibold transition-colors ${
                selected
                  ? "border-cranberry bg-cranberry text-white"
                  : "border-[rgb(198_163_107_/_.45)] bg-transparent text-ivory hover:border-gold hover:text-gold"
              }`}
              onClick={() => selectDate(date, index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              Day {index + 1}
            </button>
          )
        })}
      </div>
      <div
        role="tabpanel"
        id={`${panelId}-panel`}
        aria-labelledby={`${panelId}-tab-${Math.max(0, dates.indexOf(active))}`}
      >
        <h2 className="mt-8 font-serif text-4xl text-ivory">{formatLongDate(active)}</h2>
        {day.length === 0 ? (
          <p className="mt-6 max-w-xl font-serif text-3xl text-ivory">Coming soon</p>
        ) : (
          <ol className="mt-8 border-l border-[rgb(198_163_107_/_.35)] pl-4">
            {day.map((session) => (
              <li key={session.id} className="relative grid gap-3 border-b border-[rgb(198_163_107_/_.22)] py-6 md:grid-cols-[9rem_1fr]">
                <p className="font-semibold text-gold">{session.startsAt}–{session.endsAt}</p>
                <div>
                  <p className="text-sm tracking-[0.16em] text-gold uppercase">{session.category}</p>
                  <h3 className="mt-1 font-serif text-3xl text-ivory">{session.title}</h3>
                  {session.description ? <p className="mt-3 text-ivory/80">{session.description}</p> : null}
                  <p className="mt-3 text-sm text-ivory/75">{[session.speakerName, session.location].filter(Boolean).join(" · ")}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
