import type { Metadata } from "next"
import Image from "next/image"
import { SponsorshipForm } from "@/components/public/enquiry-form"
import { ReignEmblem } from "@/components/public/reign-logo"
import { getCachedPublicSite } from "@/server/content"

export const metadata: Metadata = {
  title: "Sponsors",
  description: "Partner with The SOVEREIGN Summit, Rotaract District 3131.",
}

export default async function SponsorsPage() {
  const site = await getCachedPublicSite()
  const published = site.sponsorTiers.filter((tier) => tier.sponsors.length > 0)
  const venuePublished = site.venue.status === "published" && Boolean(site.venue.name)

  return (
    <>
      <section className="relative min-h-[48vh] overflow-hidden bg-navy text-ivory">
        {venuePublished ? (
          <Image
            src="/images/hotel.jpg"
            alt={`${site.venue.name} — conference venue`}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-45"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 70% 60% at 70% 20%, rgb(210 33 99 / 0.28), transparent 55%), radial-gradient(ellipse 50% 40% at 10% 80%, rgb(198 163 107 / 0.18), transparent 50%), #0b1220",
            }}
            aria-hidden="true"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/55 to-transparent" />
        <div className="container-summit relative flex min-h-[48vh] flex-col justify-end gap-6 py-12 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">Partnerships</p>
            <h1 className="display mt-3 max-w-3xl text-[clamp(2.2rem,5vw,4.2rem)] text-ivory">Stand with the Summit</h1>
            <p className="mt-4 max-w-xl text-ivory/85">
              Partner with Rotaract District 3131 for a two-day residential conference that brings clubs together.
            </p>
          </div>
          {!venuePublished ? (
            <div className="mx-auto w-36 shrink-0 md:mx-0 md:w-44">
              <ReignEmblem className="h-auto w-full" />
            </div>
          ) : null}
        </div>
      </section>

      <div className="container-summit py-12 md:py-16">
        {published.length === 0 ? (
          <div className="max-w-xl border border-[rgb(198_163_107_/_.28)] bg-panel p-6 text-ivory md:p-8">
            <p className="font-serif text-3xl text-ivory">Partners will be named here soon.</p>
            <p className="mt-3 text-sm text-ivory/80">Interested in partnering? Send an enquiry below.</p>
          </div>
        ) : (
          published.map((tier) => (
            <section key={tier.id} className="mb-14">
              <h2 className="text-sm tracking-[0.2em] text-gold uppercase">{tier.name}</h2>
              <ul className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {tier.sponsors.map((sponsor) => (
                  <li key={sponsor.id} className="border border-[rgb(198_163_107_/_.28)] bg-panel p-6 text-ivory">
                    {sponsor.logoUrl ? (
                      <Image
                        src={sponsor.logoUrl}
                        alt={sponsor.name}
                        width={240}
                        height={120}
                        sizes="240px"
                        className="h-16 w-auto object-contain"
                      />
                    ) : null}
                    <h3 className="mt-4 font-serif text-3xl text-ivory">{sponsor.name}</h3>
                    {sponsor.description ? <p className="mt-3 text-ivory/80">{sponsor.description}</p> : null}
                    {sponsor.website ? (
                      <a className="mt-4 inline-block underline decoration-gold" href={sponsor.website}>
                        {sponsor.website}
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}

        <section className="mt-16 max-w-xl border-t border-[rgb(198_163_107_/_.28)] pt-12">
          <h2 className="font-serif text-4xl text-ivory">Sponsorship enquiry</h2>
          <p className="mt-3 text-ivory/80">Tell us about your organisation. This starts a conversation; it does not reserve a tier.</p>
          <div className="mt-8 border border-line bg-paper p-5 text-navy md:p-6">
            <SponsorshipForm />
          </div>
        </section>
      </div>
    </>
  )
}
