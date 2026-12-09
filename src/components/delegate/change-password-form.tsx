"use client"

import { useActionState } from "react"
import { completeMandatoryPasswordChange } from "@/app/actions/auth"

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(completeMandatoryPasswordChange, { message: "" })

  return (
    <form action={action} className="panel grid gap-4 p-5">
      {state.message ? (
        <p role="alert" className="border border-red-400/40 bg-red-950/40 px-4 py-3 text-sm text-ivory">
          {state.message}
        </p>
      ) : null}
      <label className="grid gap-2 text-sm font-medium text-ivory">
        New password
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="border border-line bg-ivory px-3 py-3 text-ink"
        />
      </label>
      <label className="grid gap-2 text-sm font-medium text-ivory">
        Confirm new password
        <input
          name="confirm"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="border border-line bg-ivory px-3 py-3 text-ink"
        />
      </label>
      <button type="submit" disabled={pending} className="btn inline-flex min-h-12 justify-center">
        {pending ? "Saving…" : "Save password and continue"}
      </button>
    </form>
  )
}