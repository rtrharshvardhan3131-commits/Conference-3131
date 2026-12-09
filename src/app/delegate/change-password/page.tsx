import { redirect } from "next/navigation"
import { ChangePasswordForm } from "@/components/delegate/change-password-form"
import { createServerSupabase } from "@/lib/supabase/server"

export const instant = false

export default async function DelegateChangePasswordPage() {
  const supabase = await createServerSupabase()
  const { data } = await supabase.auth.getUser()
  const email = data.user?.email?.trim()
  if (!email) redirect("/login")

  return (
    <section className="mx-auto grid max-w-xl gap-6 py-6 md:py-10">
      <div>
        <p className="eyebrow">First sign-in</p>
        <h1 className="mt-2 font-serif text-3xl text-ivory">Choose your password</h1>
        <p className="mt-3 text-sm leading-relaxed text-ivory/80">
          Your welcome email included a one-time password. Set a new password here before the delegate portal opens.
        </p>
      </div>
      <ChangePasswordForm email={email} />
    </section>
  )
}
