import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { PageIntro } from "@/components/public/page-intro"
import { getCachedPublicSite } from "@/server/content"

export const metadata: Metadata = {
  title: "Speakers",
  description: "Speaker line-up for The SOVEREIGN Summit, Rotaract District 3131.",
}

export default async function SpeakersPage() {
  const site = await getCachedPublicSite()
  return (
    <>
      <PageIntro
        eyebrow="Directory"
        title="Speakers"
        summary={site.speakers.length > 0 ? "Meet the speakers announced for the Summit." : "Speakers will be announced soon."}
      />
      <div className="container-summit py-12 md:py-16">
        {site.speakers.length === 0 ? (
          <div className="max-w-xl border border-[rgb(198_163_107_/_.28)] bg-panel p-6 text-ivory md:p-8">
            <p className="font-serif text-3xl text-ivory">Speakers drop soon</p>
            <p className="mt-3 text-sm text-ivory/80">Get notified when Early Bird opens and the programme takes shape.</p>
            <Link href="/#early-bird-alert" className="btn mt-6 inline-flex min-h-11">
              Get early-bird alert
            </Link>
          </div>
        ) : (
          <ul className="grid gap-12">
            {site.speakers.map((speaker) => (
              <li key={speaker.id} className="grid gap-8 border-t border-[rgb(198_163_107_/_.25)] pt-8 md:grid-cols-[16rem_1fr]">
                {speaker.photoUrl ? (
                  <Image
                    src={speaker.photoUrl}
                    alt={speaker.name}
                    width={640}
                    height={800}
                    sizes="(max-width: 768px) 100vw, 16rem"
                    className="h-80 w-full object-cover"
                  />
                ) : null}
                <div>
                  <h2 className="font-serif text-4xl text-ivory">{speaker.name}</h2>
                  <p className="mt-2 text-ivory/80">
                    {speaker.designation}
                    {speaker.organization ? `, ${speaker.organization}` : ""}
                  </p>
                  <p className="mt-5 max-w-2xl text-ivory/85">{speaker.biography}</p>
                  {speaker.sessionTitle ? <p className="mt-4 text-sm text-gold">{speaker.sessionTitle}</p> : null}
                  {speaker.links.length > 0 ? (
                    <ul className="mt-4 flex gap-4">
                      {speaker.links.map((link) => (
                        <li key={link.url}>
                          <a className="underline decoration-gold underline-offset-4" href={link.url}>
                            {link.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
