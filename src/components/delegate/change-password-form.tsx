"use client"

import { useActionState, useState } from "react"
import { completeMandatoryPasswordChange } from "@/app/actions/auth"
import { DelegateField } from "@/components/delegate/page-chrome"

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
    <DelegateField label={label}>
      <span className="relative block">
        <input
          name={name}
          type={show ? "text" : "password"}
          required
          minLength={8}
          autoComplete="new-password"
          className="delegate-field w-full pr-20"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute top-1/2 right-2 -translate-y-1/2 px-2 py-1 text-xs font-semibold text-navy underline underline-offset-2"
        >
          {show ? "Hide" : "Show"}
        </button>
      </span>
    </DelegateField>
  )
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(completeMandatoryPasswordChange, { message: "" })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  return (
    <form action={action} className="grid gap-4">
      {state.message ? (
        <p role="alert" className="rounded-lg border border-cranberry/30 bg-cranberry-soft px-4 py-3 text-sm text-navy">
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
      <p className="text-xs text-slate">Use at least 8 characters. You can show each field to check they match.</p>
      <button type="submit" disabled={pending} className="btn inline-flex min-h-12 justify-center disabled:opacity-60">
        {pending ? "Saving…" : "Save password and continue"}
      </button>
    </form>
  )
}
