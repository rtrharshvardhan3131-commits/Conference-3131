import { Suspense } from "react"
import { LoginForm } from "@/app/(public)/login/login-form"
import { PageIntro } from "@/components/public/page-intro"

async function LoginNotice({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; sent?: string; error?: string }>
}) {
  const params = await searchParams
  if (params.sent === "1") {
    return (
      <p className="container-summit surface-light mt-8 max-w-xl border border-line bg-paper px-4 py-3 text-sm text-ink">
        If that email can sign in, a link is on its way. It usually arrives within a minute. The link expires after a short time — request a new one from this page if it no longer works.
      </p>
    )
  }
  if (params.error === "expired" || params.notice === "expired") {
    return (
      <p className="container-summit surface-light mt-8 max-w-xl border border-line bg-paper px-4 py-3 text-sm text-ink">
        That sign-in link has expired or was already used. Enter your registration email below and request a new link, or sign in with your welcome email password.
      </p>
    )
  }
  if (params.notice !== "rejected") return null
  return (
    <p className="container-summit mt-8 max-w-xl border border-red-800/30 bg-red-50 px-4 py-3 text-sm text-red-900">
      The email or password was not accepted.
    </p>
  )
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; sent?: string; error?: string }>
}) {
  return (
    <>
      <PageIntro
        eyebrow="Delegates and committee"
        title="Sign in"
        summary="Delegates: use the email and one-time password from your welcome email, then set a new password on first sign-in. Committee members sign in with the password on their account. Committee access is assigned in Supabase and cannot be chosen on this form."
      />
      <Suspense>
        <LoginNotice searchParams={searchParams} />
      </Suspense>
      <LoginForm />
    </>
  )
}
