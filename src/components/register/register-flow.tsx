"use client"

import { RegistrationAccessGate } from "@/components/register/access-gate"
import { RegistrationWizard } from "@/components/register/wizard"
import type { FieldRequirements, PublicSlab } from "@/domain/public-site"

/** Client wrapper so the access-gate render prop never crosses the RSC boundary. */
export function RegisterFlow({
  slabs,
  registrationOpen,
  requirements,
  databaseReady,
  serverNow,
  policyVersion,
  paymentReviewNote,
  earlyBirdIneligibleMessage,
  paymentTestMode = false,
}: {
  slabs: PublicSlab[]
  registrationOpen: boolean
  requirements: FieldRequirements
  databaseReady: boolean
  serverNow: string
  policyVersion: string
  paymentReviewNote: string
  earlyBirdIneligibleMessage?: string
  paymentTestMode?: boolean
}) {
  return (
    <RegistrationAccessGate>
      {(access) => (
        <RegistrationWizard
          slabs={slabs}
          registrationOpen={registrationOpen}
          requirements={requirements}
          databaseReady={databaseReady}
          serverNow={serverNow}
          policyVersion={policyVersion}
          paymentReviewNote={paymentReviewNote}
          earlyBirdIneligibleMessage={earlyBirdIneligibleMessage}
          paymentTestMode={paymentTestMode}
          accessToken={access.accessToken ?? ""}
          sessionKey={access.sessionKey}
          accessMode={access.mode}
          accessExpiresAt={access.expiresAt}
        />
      )}
    </RegistrationAccessGate>
  )
}
