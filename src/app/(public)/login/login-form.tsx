"use client"

import { useActionState } from "react"
import { sendMagicLink, signIn } from "@/app/actions/auth"

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, { message: "" })
  const [linkState, linkAction, linkPending] = useActionState(sendMagicLink, { message: "" })
  return (
    <div className="container-summit surface-light grid max-w-xl gap-6 py-10 md:py-16 text-ink">
      {state.message ? <p role="alert" className="border border-red-800/30 bg-red-50 px-4 py-3 text-sm text-red-900">{state.message}</p> : null}
      <form action={action} autoComplete="on" className="grid gap-4 border border-line bg-paper px-5 py-6">
        <h2 className="font-serif text-2xl text-ink">Password</h2>
        <p className="text-sm leading-relaxed text-slate">
          Use the email and one-time password from your welcome email. After your first sign-in you will choose a new password before the portal opens.
        </p>
        <label className="grid gap-2 text-sm font-medium text-ink">
          Email
          <input name="email" type="email" required autoComplete="username" className="border border-line bg-ivory px-3 py-3 text-ink" />
        </label>
        <label className="grid gap-2 text-sm font-medium text-ink">
          Password
          <input name="password" type="password" required minLength={8} autoComplete="current-password" className="border border-line bg-ivory px-3 py-3 text-ink" />
        </label>
        <p className="text-xs text-slate">Your browser may offer to save the password after a successful sign-in.</p>
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <form action={linkAction} className="grid gap-4 border border-line bg-paper px-5 py-6">
        <h2 className="font-serif text-2xl text-ink">Sign-in link</h2>
        <p className="text-sm leading-relaxed text-slate">Optional fallback if you cannot use your welcome email password. Links expire — request a new one here if needed.</p>
        {linkState.message ? <p role="alert" className="border border-red-800/30 bg-red-50 px-4 py-3 text-sm text-red-900">{linkState.message}</p> : null}
        <label className="grid gap-2 text-sm font-medium text-ink">
          Email
          <input name="email" type="email" required autoComplete="email" className="border border-line bg-ivory px-3 py-3 text-ink" />
        </label>
        <button type="submit" disabled={linkPending} className="btn-ghost inline-flex">
          {linkPending ? "Sending…" : "Email me a link"}
        </button>
      </form>
    </div>
  )
}
