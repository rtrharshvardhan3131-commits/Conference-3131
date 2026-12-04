import type { Metadata } from "next"
import Link from "next/link"
import { PageIntro } from "@/components/public/page-intro"
import { getCachedPublicSite } from "@/server/content"

export const metadata: Metadata = {
  title: "Venue",
  description: "Venue details for The SOVEREIGN Summit, Rotaract District 3131.",
}

export default async function VenuePage() {
  const site = await getCachedPublicSite()
  const published = site.venue.status === "published" && site.venue.name
  const blocks = published
    ? [
        ["Address", site.venue.address],
        ["Accommodation", site.venue.accommodation],
        ["Check-in and check-out", site.venue.checkIn],
        ["Meals", site.venue.meals],
        ["Transportation", site.venue.transport],
        ["Parking", site.venue.parking],
        ["Accessibility", site.venue.accessibility],
        ["Guidelines", site.venue.guidelines],
      ]
    : []

  return (
    <>
      <PageIntro
        eyebrow="Place"
        title={published ? site.venue.name ?? "Venue" : "Venue"}
        summary={
          published
            ? site.venue.address ?? undefined
            : `Preferred region: ${site.venue.region}. The final venue will be announced soon.`
        }
      />
      <div className="container-summit py-12 md:py-16">
        {published ? (
          <dl className="max-w-3xl divide-y divide-[rgb(198_163_107_/_.22)] border-y border-[rgb(198_163_107_/_.22)] text-ivory">
            {blocks
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={String(label)} className="grid gap-2 py-6 md:grid-cols-[14rem_1fr]">
                  <dt className="text-sm tracking-[0.16em] text-gold uppercase">{label}</dt>
                  <dd className="text-ivory/85">{value}</dd>
                </div>
              ))}
            {site.venue.mapUrl ? (
              <div className="py-6">
                <a className="underline decoration-gold underline-offset-4" href={site.venue.mapUrl}>
                  Open the map
                </a>
              </div>
            ) : null}
          </dl>
        ) : (
          <div className="max-w-xl border border-[rgb(198_163_107_/_.28)] bg-panel p-6 text-ivory md:p-8">
            <p className="font-serif text-3xl text-ivory">Venue drops soon</p>
            <p className="mt-3 text-sm text-ivory/80">
              Preferred region: {site.venue.region}. Get an early-bird alert and we will write when the venue is announced.
            </p>
            <Link href="/#early-bird-alert" className="btn mt-6 inline-flex min-h-11">
              Get early-bird alert
            </Link>
          </div>
        )}
      </div>
    </>
  )
}
