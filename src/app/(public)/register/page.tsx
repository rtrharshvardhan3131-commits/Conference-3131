import type { Metadata } from "next"
import { Suspense } from "react"
import { connection } from "next/server"
import { EarlyBirdAlertForm } from "@/components/public/early-bird-alert"
import { RegistrationWizard } from "@/components/register/wizard"
import { PageIntro } from "@/components/public/page-intro"
import { isEasebuzzConfigured, supabaseSecretKey } from "@/lib/env"
import { getCachedPublicSite } from "@/server/content"

export const metadata: Metadata = {
  title: "Register",
  description: "Register for The SOVEREIGN Summit, or join the Early Bird alert list while registration is closed.",
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<PageIntro eyebrow="RIY 2026–27" title="Register" summary="Checking registration status…" />}>
      <RegisterBody />
    </Suspense>
  )
}

async function RegisterBody() {
  await connection()
  const site = await getCachedPublicSite()
  const summary = site.event.registrationOpen
    ? "Your seat is confirmed once your payment is verified, and we will email your delegate pass."
    : "Registration is not open yet. Leave your details for an Early Bird alert."

  return (
    <>
      <section className="border-b border-[rgb(198_163_107_/_.3)] px-6 py-6 text-ivory lg:hidden">
        <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">{site.event.rotaractYear}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold">
          {site.event.registrationOpen ? "Register" : "Early Bird alert"}
        </h1>
        {!site.event.registrationOpen ? (
          <p className="mt-2 text-sm text-ivory/80">Opening soon · be first in line</p>
        ) : null}
      </section>
      <div className="hidden lg:block">
        <PageIntro eyebrow={site.event.rotaractYear} title={site.event.registrationOpen ? "Register" : "Early Bird alert"} summary={summary} />
      </div>
      <div className="container-summit min-w-0 max-w-3xl py-5 lg:py-16">
        <div className="border border-[rgb(198_163_107_/_.3)] bg-panel p-4 text-ivory md:p-6 [&_.panel]:bg-navy [&_.border-line]:border-[rgb(198_163_107_/_.25)] [&_input]:bg-navy [&_input]:text-ivory [&_select]:bg-navy [&_select]:text-ivory [&_label]:text-ivory [&_.text-slate]:text-ivory/80 [&_.text-ink]:text-ivory [&_.text-navy]:text-ivory [&_.bg-ivory]:bg-navy [&_.bg-paper]:bg-navy [&_.bg-paper]:text-ivory">
          {site.event.registrationOpen ? (
            <RegistrationWizard
              slabs={site.slabs}
              registrationOpen={site.event.registrationOpen}
              requirements={site.event.fieldRequirements}
              databaseReady={Boolean(supabaseSecretKey()) && !site.unavailable}
              serverNow={new Date().toISOString()}
              policyVersion={site.event.policyVersion}
              paymentReviewNote={site.event.paymentReviewNote}
              gatewayReady={isEasebuzzConfigured()}
            />
          ) : (
            <div>
              <p className="font-serif text-2xl md:text-3xl">Be first in line for Early Bird</p>
              <p className="mt-3 text-sm text-ivory/80">
                Registration is closed for now. Share your details and we will write when Early Bird opens.
              </p>
              <div className="mt-6">
                <EarlyBirdAlertForm />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
