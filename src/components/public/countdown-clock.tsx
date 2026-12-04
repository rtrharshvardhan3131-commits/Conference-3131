"use client"

import { useEffect, useState } from "react"

function kolkataDay(now: number, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now))
}

function countdownParts(now: number, target: number, startDate: string, endDate: string, timeZone: string) {
  const today = kolkataDay(now, timeZone)
  if (today > endDate) return { status: "The Summit has concluded." as const }
  if (today >= startDate && today <= endDate) return { status: "The Summit is underway." as const }
  const remaining = Math.max(0, target - now)
  const days = Math.floor(remaining / 86400000)
  const hours = Math.floor((remaining % 86400000) / 3600000)
  const minutes = Math.floor((remaining % 3600000) / 60000)
  const seconds = Math.floor((remaining % 60000) / 1000)
  const parts: Array<readonly [string, string, number]> = []
  if (days > 0) parts.push(["days", "Days", days])
  parts.push(["hours", "Hours", hours], ["minutes", "Minutes", minutes], ["seconds", "Seconds", seconds])
  return { parts }
}

export function CountdownClock({
  target,
  label,
  startDate,
  endDate,
  timeZone,
  serverNow,
  tone = "band",
}: {
  target: number
  label: string
  startDate: string
  endDate: string
  timeZone: string
  serverNow: number
  tone?: "paper" | "rail" | "band"
}) {
  const [now, setNow] = useState(serverNow)

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduceMotion) {
      setNow(Date.now())
      return
    }
    const update = () => setNow(Date.now())
    update()
    const id = window.setInterval(update, 1000)
    const onVisible = () => {
      if (document.visibilityState === "visible") update()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [])

  const clock = countdownParts(now, target, startDate, endDate, timeZone)
  const band = tone === "band" || tone === "rail"

  if ("status" in clock) {
    return <p className={`text-lg font-semibold ${band ? "text-ivory" : "text-cranberry"}`}>{clock.status}</p>
  }

  const columns = clock.parts.length + 1

  return (
    <div
      className="grid gap-4 md:items-end"
      style={{ gridTemplateColumns: `minmax(0,1.1fr) repeat(${clock.parts.length}, minmax(0,1fr))` }}
      aria-live="polite"
    >
      <p className="eyebrow md:pr-3">{label}</p>
      {clock.parts.map(([unit, partLabel, value], index) => (
        <div
          key={unit}
          className={`text-center ${index > 0 ? "md:border-l md:border-[rgb(198_163_107_/_.25)]" : ""} md:px-2`}
        >
          <p className="font-serif text-[clamp(1.75rem,4vw,2.65rem)] leading-none font-semibold text-ivory tabular-nums">
            {String(value).padStart(2, "0")}
          </p>
          <p className="mt-1.5 text-[0.6rem] tracking-[0.14em] text-gold uppercase">{partLabel}</p>
        </div>
      ))}
      <span className="sr-only">{columns} countdown units</span>
    </div>
  )
}
