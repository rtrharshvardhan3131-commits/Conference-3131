import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { connection } from "next/server"
import { RegistrationAccessGate } from "@/components/register/access-gate"
import { RegistrationWizard } from "@/components/register/wizard"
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
    <Suspense fallback={<SummitLoader label="Opening registration" fullscreen />}>
      <RegisterBody />
    </Suspense>
  )
}

async function RegisterBody() {
  await connection()
  const site = await getCachedPublicSite()
  const summary = site.event.registrationOpen
    ? "Your seat is confirmed once your payment is verified, and we will email your delegate pass."
    : "Registration and Early Bird are opening soon. Check back here when registration begins."

  return (
    <>
      <section className="border-b border-[rgb(198_163_107_/_.3)] px-6 py-6 text-ivory lg:hidden">
        <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">{site.event.rotaractYear}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold">Register</h1>
        {!site.event.registrationOpen ? (
          <p className="mt-2 text-sm text-ivory/80">Opening soon · Early Bird first</p>
        ) : null}
      </section>
      <div className="hidden lg:block">
        <PageIntro eyebrow={site.event.rotaractYear} title="Register" summary={summary} />
      </div>
      <div className="container-form min-w-0 overflow-x-clip py-5 sm:py-10">
        <div className="register-dark min-w-0 border border-[rgb(198_163_107_/_.3)] bg-panel p-4 text-ivory sm:p-5 [&_.panel]:bg-navy [&_.border-line]:border-[rgb(198_163_107_/_.25)] [&_input]:bg-navy [&_input]:text-ivory [&_select]:bg-navy [&_select]:text-ivory [&_textarea]:bg-navy [&_textarea]:text-ivory [&_label]:text-ivory [&_.text-slate]:text-ivory/80 [&_.text-ink]:text-ivory [&_.text-navy]:text-ivory [&_.bg-ivory]:bg-navy [&_.bg-paper]:bg-navy [&_.bg-paper]:text-ivory [&_option]:bg-navy [&_option]:text-ivory">
          {site.event.registrationOpen ? (
            <RegistrationAccessGate>
              {(access) => (
                <RegistrationWizard
                  slabs={site.slabs}
                  registrationOpen={site.event.registrationOpen}
                  requirements={site.event.fieldRequirements}
                  databaseReady={Boolean(supabaseSecretKey()) && !site.unavailable}
                  serverNow={new Date().toISOString()}
                  policyVersion={site.event.policyVersion}
                  paymentReviewNote={site.event.paymentReviewNote}
                  earlyBirdIneligibleMessage={site.event.earlyBirdIneligibleMessage}
                  paymentTestMode={false}
                  accessToken={access.accessToken ?? ""}
                />
              )}
            </RegistrationAccessGate>
          ) : (
            <div>
              <p className="font-serif text-2xl md:text-3xl">Registration opening soon</p>
              <p className="mt-3 text-sm text-ivory/80">
                Early Bird will open first. Return here when registration begins, or explore the Summit while you wait.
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
