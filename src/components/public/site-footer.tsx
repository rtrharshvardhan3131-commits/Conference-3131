import Image from "next/image"
import Link from "next/link"
import type { PublicSite } from "@/domain/public-site"
import { DistrictLogo } from "@/components/public/district-logo"
import { hostClubs } from "@/content/host-clubs"

const links = [
  ["About", "/about"],
  ["Agenda", "/agenda"],
  ["Venue", "/venue"],
  ["Sponsors", "/sponsors"],
  ["FAQ", "/faq"],
  ["Contact", "/contact"],
  ["Privacy Policy", "/privacy"],
  ["Terms and Conditions", "/terms"],
  ["Refund and Cancellation Policy", "/refunds"],
  ["Accessibility", "/accessibility"],
] as const

export function SiteFooter({ site }: { site: PublicSite }) {
  return (
    <footer className="mt-0 w-full max-w-full border-t border-[rgb(198_163_107_/_.28)] bg-[rgb(8_12_20)] text-ivory">
      <div className="gateway-pad grid min-w-0 gap-8 py-10 md:grid-cols-3 md:gap-10 md:py-12">
        <div>
          <div className="inline-block bg-ivory px-2.5 py-1.5">
            <DistrictLogo className="h-8 w-auto" />
          </div>
          <p className="mt-4 font-serif text-xl font-semibold">{site.event.name}</p>
          <p className="mt-1.5 text-sm font-semibold text-gold">{site.event.districtName}</p>
          <p className="mt-2 text-sm text-ivory/70">{site.event.subtitle}</p>
          <p className="mt-2 text-sm text-ivory/70">
            Host clubs: {hostClubs.map((club) => club.shortName).join(", ")}.
          </p>
        </div>
        <div>
          <p className="eyebrow">Visit</p>
          <ul className="mt-3 grid min-w-0 gap-1 md:grid-cols-2">
            {links.map(([label, href]) => (
              <li key={href} className="min-w-0">
                <Link href={href} className="block break-words py-0.5 text-sm text-ivory/70 transition-colors hover:text-ivory">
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
            <p className="mt-3 text-sm text-ivory/70">A public mailbox will be published by the organising committee.</p>
          )}
          {site.event.publicPhone ? <p className="mt-1.5 text-sm">{site.event.publicPhone}</p> : null}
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
        <div className="gateway-pad grid gap-2 py-5 sm:grid-cols-2 lg:grid-cols-4">
          {hostClubs.map((club) => (
            <div key={club.id} className="flex items-center justify-center bg-ivory px-2.5 py-2">
              <Image
                src={club.logoSrc}
                alt={club.name}
                width={club.width}
                height={club.height}
                sizes="160px"
                className="h-7 w-auto max-w-full object-contain"
              />
            </div>
          ))}
        </div>
        <p className="gateway-pad border-t border-[rgb(198_163_107_/_.18)] py-4 text-sm text-ivory/55">
          © {site.event.rotaractYear} {site.event.districtName}. {site.event.name}.
        </p>
      </div>
    </footer>
  )
}
