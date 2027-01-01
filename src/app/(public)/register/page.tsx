import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { connection } from "next/server"
import { RegisterFlow } from "@/components/register/register-flow"
import { PageIntro } from "@/components/public/page-intro"
import { SummitLoader } from "@/components/ui/summit-loader"
import { supabaseSecretKey } from "@/lib/env"
import { getCachedPublicSite } from "@/server/content"

export const metadata: Metadata = {
  title: "Register",
  description: "Register for The SOVEREIGN Summit, Rotaract District 3131.",
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<SummitLoader label="Loading registration" fullscreen />}>
      <RegisterBody />
    </Suspense>
  )
}

async function RegisterBody() {
  await connection()
  const site = await getCachedPublicSite()
  const summary = site.event.registrationOpen
    ? "Your seat is confirmed once your payment is verified, and we will email your delegate pass."
    : "Registration and First Slab are opening soon. Check back here when registration begins."

  return (
    <>
      <section className="border-b border-[rgb(198_163_107_/_.22)] px-6 py-7 text-ivory lg:hidden">
        <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">{site.event.rotaractYear}</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-[-0.03em]">Register</h1>
        {!site.event.registrationOpen ? (
          <p className="mt-2 text-sm text-ivory/80">Opening soon · First Slab first</p>
        ) : null}
      </section>
      <div className="hidden lg:block">
        <PageIntro eyebrow={site.event.rotaractYear} title="Register" summary={summary} />
      </div>
      <div className="container-form min-w-0 max-w-full overflow-x-clip py-6 sm:py-12">
        <div className="register-dark register-shell min-w-0 max-w-full overflow-hidden p-5 text-ivory sm:p-7 [&_.panel]:bg-navy/80 [&_.border-line]:border-[rgb(198_163_107_/_.25)] [&_label]:text-ivory [&_.text-slate]:text-ivory/75 [&_.text-ink]:text-ivory [&_.text-navy]:text-ivory [&_.bg-ivory]:bg-[rgb(11_18_32_/_0.72)] [&_.bg-paper]:bg-[rgb(11_18_32_/_0.72)] [&_.bg-paper]:text-ivory [&_option]:bg-navy [&_option]:text-ivory">
          {site.event.registrationOpen ? (
            <RegisterFlow
              slabs={site.slabs}
              registrationOpen={site.event.registrationOpen}
              requirements={site.event.fieldRequirements}
              databaseReady={Boolean(supabaseSecretKey()) && !site.unavailable}
              serverNow={new Date().toISOString()}
              policyVersion={site.event.policyVersion}
              paymentReviewNote={site.event.paymentReviewNote}
              earlyBirdIneligibleMessage={site.event.earlyBirdIneligibleMessage}
              hostCouncilRegistrationOpen={site.event.hostCouncilRegistrationOpen}
              hostCouncilOpensUntil={site.event.hostCouncilOpensUntil}
              paymentTestMode={false}
            />
          ) : (
            <div>
              <p className="font-serif text-2xl md:text-3xl">Registration opening soon</p>
              <p className="mt-3 text-sm leading-relaxed text-ivory/80">
                First Slab will open first. Return here when registration begins, or explore the Summit while you wait.
              </p>
              <Link href="/" className="btn mt-6 flex min-h-12 w-full items-center justify-center text-base">
                Back to home
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
