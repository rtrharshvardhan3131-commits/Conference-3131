"use client"

import { useActionState, useState } from "react"
import { completeMandatoryPasswordChange } from "@/app/actions/auth"

function PasswordField({
  name,
  label,
  show,
  onToggle,
}: {
  name: string
  label: string
  show: boolean
  onToggle: () => void
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-ivory">
      {label}
      <span className="relative block">
        <input
          name={name}
          type={show ? "text" : "password"}
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full border border-line bg-ivory px-3 py-3 pr-20 text-ink"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute top-1/2 right-2 -translate-y-1/2 px-2 py-1 text-xs font-semibold text-navy underline underline-offset-2"
        >
          {show ? "Hide" : "Show"}
        </button>
      </span>
    </label>
  )
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(completeMandatoryPasswordChange, { message: "" })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  return (
    <form action={action} className="panel grid gap-4 p-5">
      {state.message ? (
        <p role="alert" className="border border-red-400/40 bg-red-950/40 px-4 py-3 text-sm text-ivory">
          {state.message}
        </p>
      ) : null}
      <PasswordField
        name="password"
        label="New password"
        show={showPassword}
        onToggle={() => setShowPassword((value) => !value)}
      />
      <PasswordField
        name="confirm"
        label="Confirm new password"
        show={showConfirm}
        onToggle={() => setShowConfirm((value) => !value)}
      />
      <p className="text-xs text-ivory/70">Use at least 8 characters. You can show each field to check they match.</p>
      <button type="submit" disabled={pending} className="btn inline-flex min-h-12 justify-center disabled:opacity-60">
        {pending ? "Saving…" : "Save password and continue"}
      </button>
    </form>
  )
}
