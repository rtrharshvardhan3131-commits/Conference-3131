import { connection } from "next/server"
import { CountdownClock } from "@/components/public/countdown-clock"

export async function LiveCountdown({
  startDate,
  endDate,
  timeZone,
  tone = "band",
  label = "Summit begins in",
}: {
  startDate: string
  endDate: string
  timeZone: string
  tone?: "paper" | "rail" | "band"
  label?: string
}) {
  await connection()
  // Request time after connection() so the first paint matches the server render.
  // eslint-disable-next-line react-hooks/purity
  const serverNow = Date.now()
  const target = new Date(`${startDate}T00:00:00+05:30`).getTime()
  return (
    <CountdownClock
      target={target}
      label={label}
      startDate={startDate}
      endDate={endDate}
      timeZone={timeZone}
      serverNow={serverNow}
      tone={tone}
    />
  )
}
