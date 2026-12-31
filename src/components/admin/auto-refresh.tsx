"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

/** Soft-refreshes the current admin RSC page while the tab is visible. */
export function AdminAutoRefresh({
  intervalMs = 5000,
  label = "Live",
}: {
  intervalMs?: number
  label?: string
}) {
  const router = useRouter()
  const [updatedAt, setUpdatedAt] = useState(() => new Date())

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined

    function refresh() {
      if (document.visibilityState !== "visible") return
      router.refresh()
      setUpdatedAt(new Date())
    }

    function arm() {
      if (timer) clearInterval(timer)
      if (document.visibilityState !== "visible") return
      timer = setInterval(refresh, intervalMs)
    }

    function onVisibility() {
      if (document.visibilityState === "visible") {
        refresh()
        arm()
      } else if (timer) {
        clearInterval(timer)
        timer = undefined
      }
    }

    arm()
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      if (timer) clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [intervalMs, router])

  const time = updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })

  return (
    <p className="text-xs tracking-[0.12em] text-slate uppercase" aria-live="polite">
      {label} · updates every {Math.round(intervalMs / 1000)}s · {time}
    </p>
  )
}
