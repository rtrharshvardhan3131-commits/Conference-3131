import { Suspense } from "react"
import { LiveCountdown } from "@/components/public/countdown"

export function HomeCountdown({
  startDate,
  endDate,
  timeZone,
}: {
  startDate: string
  endDate: string
  timeZone: string
}) {
  return (
    <section className="gateway-pad">
      <div className="border border-[rgb(198_163_107_/_.25)] bg-[rgb(18_28_46_/_0.88)] px-4 py-5 md:px-6 md:py-6">
        <Suspense fallback={<CountdownFallback />}>
          <LiveCountdown
            startDate={startDate}
            endDate={endDate}
            timeZone={timeZone}
            tone="band"
            label="Summit begins in"
          />
        </Suspense>
      </div>
    </section>
  )
}

function CountdownFallback() {
  return (
    <div className="grid gap-4 md:grid-cols-5 md:items-end" aria-hidden="true">
      <p className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase md:col-span-1">Summit begins in</p>
      {["Days", "Hours", "Minutes", "Seconds"].map((label) => (
        <div key={label} className="text-center md:border-l md:border-[rgb(198_163_107_/_.25)] md:px-2">
          <p className="font-serif text-[28px] leading-none text-ivory lg:text-[40px]">--</p>
          <p className="mt-1.5 text-[0.6rem] tracking-[0.14em] text-gold uppercase">{label}</p>
        </div>
      ))}
    </div>
  )
}
