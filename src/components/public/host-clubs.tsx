import Image from "next/image"
import { hostClubs } from "@/content/host-clubs"

export function HostClubsGrid({
  tone = "dark",
  compact = false,
}: {
  tone?: "dark" | "light"
  compact?: boolean
}) {
  const panel = tone === "dark" ? "bg-ivory" : "bg-paper border border-line"
  const caption = tone === "dark" ? "text-ivory/70" : "text-slate"

  return (
    <ul className={`grid gap-3 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
      {hostClubs.map((club) => (
        <li key={club.id} className="min-w-0">
          <div className={`flex min-h-[68px] items-center justify-center px-3 py-2.5 ${panel}`}>
            <Image
              src={club.logoSrc}
              alt={club.name}
              width={club.width}
              height={club.height}
              sizes={compact ? "(max-width: 640px) 80vw, 240px" : "(max-width: 1024px) 40vw, 180px"}
              className="h-9 w-auto max-w-full object-contain md:h-10"
            />
          </div>
          <p className={`mt-1.5 text-xs leading-snug ${caption}`}>{club.name}</p>
        </li>
      ))}
    </ul>
  )
}

export function HostClubsSection({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const title = tone === "dark" ? "text-ivory" : "text-navy"
  const body = tone === "dark" ? "text-ivory/70" : "text-slate"

  return (
    <section className={tone === "dark" ? "gateway-pad py-11 md:py-14" : "container-summit py-8 md:py-10"}>
      <p className="eyebrow">Host clubs</p>
      <h2 className={`section-title mt-2 ${title}`}>Four clubs, one summit</h2>
      {tone === "dark" ? <div className="section-rule" aria-hidden="true" /> : null}
      <p className={`mt-3 max-w-2xl text-sm ${body}`}>
        The SOVEREIGN Summit is hosted by these Rotaract clubs of District 3131.
      </p>
      <div className="mt-6">
        <HostClubsGrid tone={tone} />
      </div>
    </section>
  )
}
