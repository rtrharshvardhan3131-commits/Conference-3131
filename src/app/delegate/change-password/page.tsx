import { ChangePasswordForm } from "@/components/delegate/change-password-form"
import {
  DelegateCard,
  DelegateKicker,
  DelegateLead,
  DelegateTitle,
} from "@/components/delegate/page-chrome"

export const instant = false

export default function DelegateChangePasswordPage() {
  return (
    <section className="mx-auto grid max-w-xl gap-6 py-2">
      <div>
        <DelegateKicker>First sign-in</DelegateKicker>
        <DelegateTitle>Choose your password</DelegateTitle>
        <DelegateLead>
          Your welcome email included a one-time password. Set a new password here before the delegate portal opens.
        </DelegateLead>
      </div>
      <DelegateCard>
        <ChangePasswordForm />
      </DelegateCard>
    </section>
  )
}
