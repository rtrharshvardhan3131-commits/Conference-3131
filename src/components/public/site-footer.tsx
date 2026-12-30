import Image from "next/image"
import Link from "next/link"
import type { PublicSite } from "@/domain/public-site"
import { DistrictLogo } from "@/components/public/district-logo"
import { hostClubs } from "@/content/host-clubs"

export function SiteFooter({
  site,
  showSpeakers = false,
  showVenue = false,
  showSponsors = false,
}: {
  site: PublicSite
  showSpeakers?: boolean
  showVenue?: boolean
  showSponsors?: boolean
}) {
  const links = [
    ["About", "/about"],
    ["Agenda", "/agenda"],
    ...(showVenue ? [["Venue", "/venue"] as const] : []),
    ...(showSpeakers ? [["Speakers", "/speakers"] as const] : []),
    ...(showSponsors ? [["Sponsors", "/sponsors"] as const] : []),
    ["FAQ", "/faq"],
    ["Contact", "/contact"],
    ["Privacy Policy", "/privacy"],
    ["Terms and Conditions", "/terms"],
    ["Refund and Cancellation Policy", "/refunds"],
    ["Accessibility", "/accessibility"],
  ] as const

  return (
    <footer className="mt-0 w-full max-w-full border-t border-[rgb(198_163_107_/_.22)] bg-[rgb(8_12_20)] text-ivory">
      <div className="gateway-pad grid min-w-0 gap-8 py-12 md:grid-cols-3 md:gap-10 md:py-16">
        <div>
          <div className="inline-block rounded-lg bg-ivory px-3 py-2">
            <DistrictLogo className="h-8 w-auto" />
          </div>
          <p className="mt-4 font-serif text-xl font-semibold">{site.event.name}</p>
          <p className="mt-1.5 text-sm font-semibold text-gold">{site.event.districtName}</p>
          <p className="mt-2 text-sm text-ivory/80">{site.event.subtitle}</p>
          <p className="mt-2 text-sm text-ivory/80">
            Host clubs: {hostClubs.map((club) => club.shortName).join(", ")}.
          </p>
        </div>
        <div>
          <p className="eyebrow">Visit</p>
          <ul className="mt-3 grid min-w-0 gap-1 md:grid-cols-2">
            {links.map(([label, href]) => (
              <li key={href} className="min-w-0">
                <Link href={href} className="block break-words py-1 text-sm text-ivory/80 transition-colors hover:text-ivory">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="eyebrow">Contact</p>
          {site.event.publicEmail ? (
            <a className="mt-3 block min-h-11 text-sm text-ivory underline decoration-gold underline-offset-4" href={`mailto:${site.event.publicEmail}`}>
              {site.event.publicEmail}
            </a>
          ) : (
            <p className="mt-3 text-sm text-ivory/80">
              Use the{" "}
              <Link href="/contact" className="underline decoration-gold underline-offset-4">
                contact form
              </Link>{" "}
              to reach the organising team.
            </p>
          )}
          {site.event.publicPhone ? <p className="mt-1.5 text-sm text-ivory/90">{site.event.publicPhone}</p> : null}
          {site.event.socialLinks.length > 0 ? (
            <ul className="mt-3 space-y-1.5">
              {site.event.socialLinks.map((link) => (
                <li key={link.url}>
                  <a href={link.url} className="text-sm text-ivory underline decoration-gold underline-offset-4" rel="noreferrer">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      <div className="border-t border-[rgb(198_163_107_/_.18)]">
        <div className="gateway-pad grid grid-cols-2 gap-2 py-5 sm:grid-cols-4">
          {hostClubs.map((club) => (
            <div key={club.id} className="flex h-14 items-center justify-center bg-ivory px-2.5 py-2">
              <Image
                src={club.logoSrc}
                alt={club.name}
                width={club.width}
                height={club.height}
                sizes="160px"
                loading="lazy"
                className="h-8 w-auto max-w-full object-contain"
              />
            </div>
          ))}
        </div>
        <p className="gateway-pad border-t border-[rgb(198_163_107_/_.18)] py-4 text-sm text-ivory/65">
          © {site.event.rotaractYear} {site.event.districtName}. {site.event.name}.
        </p>
      </div>
    </footer>
  )
}
