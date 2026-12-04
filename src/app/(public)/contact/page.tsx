import type { Metadata } from "next"
import { ContactForm } from "@/components/public/enquiry-form"
import { HostClubsGrid } from "@/components/public/host-clubs"
import { PageIntro } from "@/components/public/page-intro"
import { whatsAppChatUrl } from "@/domain/experience"
import { getCachedPublicSite } from "@/server/content"

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the organising team for The SOVEREIGN Summit.",
}

export default async function ContactPage() {
  const site = await getCachedPublicSite()
  const whatsapp = site.event.publicPhone ? whatsAppChatUrl(site.event.publicPhone) : null

  return (
    <>
      <PageIntro eyebrow="Write to us" title="Contact" summary="Send a message to the organising team. We read every note." />
      <div className="container-form grid gap-5 py-8">
        {site.event.publicEmail || whatsapp ? (
          <div className="border border-line bg-paper p-4 text-navy sm:p-5">
            <p className="text-sm font-semibold tracking-[0.14em] text-gold-ink uppercase">Reach us directly</p>
            {site.event.publicEmail ? (
              <a className="mt-3 flex min-h-12 items-center text-base font-semibold text-navy underline" href={`mailto:${site.event.publicEmail}`}>
                {site.event.publicEmail}
              </a>
            ) : null}
            {whatsapp ? (
              <a className="btn mt-3 flex min-h-12 w-full items-center justify-center text-base" href={whatsapp} rel="noreferrer" target="_blank">
                WhatsApp helpline
              </a>
            ) : site.event.publicPhone ? (
              <a className="mt-3 flex min-h-12 items-center text-base font-semibold text-navy underline" href={`tel:${site.event.publicPhone}`}>
                {site.event.publicPhone}
              </a>
            ) : null}
          </div>
        ) : null}

        <div className="border border-line bg-paper px-4 py-5 text-navy sm:px-5 sm:py-6">
          <ContactForm />
        </div>

        <div className="border border-line bg-paper px-4 py-5 text-navy sm:px-5">
          <p className="text-[0.8rem] tracking-[0.14em] text-gold-ink uppercase">Host clubs</p>
          <p className="mt-1.5 font-serif text-2xl text-navy">Four clubs hosting the Summit.</p>
          <div className="mt-4">
            <HostClubsGrid tone="light" compact />
          </div>
        </div>
      </div>
    </>
  )
}
