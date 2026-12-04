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
  return { days, hours, minutes, seconds }
}

export function CountdownClock({
  target,
  label,
  startDate,
  endDate,
  timeZone,
  serverNow,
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
    if (reduceMotion) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    const onVisible = () => {
      if (document.visibilityState === "visible") setNow(Date.now())
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [])

  const clock = countdownParts(now, target, startDate, endDate, timeZone)

  if ("status" in clock) {
    return <p className="text-base font-semibold text-ivory">{clock.status}</p>
  }

  const units = [
    { key: "days", label: "Days", value: clock.days, hideIfZero: true, alwaysMobile: true },
    { key: "hours", label: "Hrs", value: clock.hours },
    { key: "minutes", label: "Min", value: clock.minutes },
    { key: "seconds", label: "Sec", value: clock.seconds, desktopOnly: true },
  ].filter((unit) => {
    if (unit.hideIfZero && unit.value <= 0) return false
    return true
  })

  return (
    <div aria-live="polite">
      <p className="eyebrow mb-2">{label}</p>
      <div className="flex items-end justify-between gap-1 sm:gap-2">
        {units.map((unit, index) => (
          <div
            key={unit.key}
            className={`min-w-0 flex-1 text-center ${unit.desktopOnly ? "hidden sm:block" : ""} ${
              index > 0 ? "border-l border-[rgb(198_163_107_/_.25)]" : ""
            }`}
          >
            <p className="font-serif text-[clamp(1.35rem,6.5vw,2.1rem)] leading-none font-semibold text-ivory tabular-nums">
              {String(unit.value).padStart(2, "0")}
            </p>
            <p className="mt-1 text-[0.7rem] tracking-[0.12em] text-gold uppercase">{unit.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
