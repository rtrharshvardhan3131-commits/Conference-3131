import type { Metadata } from "next"
import Link from "next/link"
import { AgendaBoard } from "@/components/public/agenda-board"
import { PageIntro } from "@/components/public/page-intro"
import { getCachedPublicSite } from "@/server/content"

export const metadata: Metadata = { title: "Agenda" }

export default async function AgendaPage() {
  const site = await getCachedPublicSite()
  const dates = [site.event.startDate, site.event.endDate]
  return (
    <>
      <PageIntro
        eyebrow="Programme"
        title="Agenda"
        summary={site.sessions.length > 0 ? "The published conference programme for both days." : "Agenda drops soon. Get notified when sessions go live."}
      />
      <div className="container-summit py-12">
        {site.sessions.length === 0 ? (
          <div className="max-w-xl border border-[rgb(198_163_107_/_.28)] bg-panel p-6 text-ivory md:p-8">
            <p className="font-serif text-3xl text-ivory">Agenda drops soon</p>
            <p className="mt-3 text-sm text-ivory/80">We will publish sessions here as they are confirmed. Get an early-bird alert so you hear first.</p>
            <Link href="/#early-bird-alert" className="btn mt-6 inline-flex min-h-11">
              Get early-bird alert
            </Link>
          </div>
        ) : (
          <>
            <AgendaBoard dates={dates} sessions={site.sessions} />
            <Link href="/agenda/event.ics" className="btn mt-8 inline-flex min-h-11">
              Add to calendar
            </Link>
          </>
        )}
      </div>
    </>
  )
}
