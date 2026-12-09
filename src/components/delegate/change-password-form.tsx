"use client"

import { useActionState, useEffect, useState } from "react"
import { completeMandatoryPasswordChange } from "@/app/actions/auth"

function PasswordField({
  name,
  label,
  show,
  onToggle,
  onChange,
}: {
  name: string
  label: string
  show: boolean
  onToggle: () => void
  onChange?: (value: string) => void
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
          onChange={(event) => onChange?.(event.target.value)}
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

async function offerBrowserPasswordSave(email: string, password: string) {
  try {
    const PasswordCredentialCtor = (
      window as unknown as {
        PasswordCredential?: new (data: { id: string; password: string }) => Credential
      }
    ).PasswordCredential
    if (!PasswordCredentialCtor || !navigator.credentials?.store) return
    await navigator.credentials.store(new PasswordCredentialCtor({ id: email, password }))
  } catch {
    // Browser declined or does not support the Credential Management API.
  }
}

export function ChangePasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(completeMandatoryPasswordChange, {
    message: "",
    saved: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [passwordValue, setPasswordValue] = useState("")

  useEffect(() => {
    if (!state.saved) return
    let cancelled = false
    void (async () => {
      if (passwordValue) await offerBrowserPasswordSave(email, passwordValue)
      if (!cancelled) window.location.assign("/delegate")
    })()
    return () => {
      cancelled = true
    }
  }, [state.saved, email, passwordValue])

  return (
    <form action={action} autoComplete="on" className="panel grid gap-4 p-5">
      {state.message ? (
        <p role="alert" className="border border-red-400/40 bg-red-950/40 px-4 py-3 text-sm text-ivory">
          {state.message}
        </p>
      ) : null}
      <label className="grid gap-2 text-sm font-medium text-ivory">
        Email
        <input
          name="username"
          type="email"
          value={email}
          readOnly
          autoComplete="username"
          className="w-full border border-line bg-ivory/90 px-3 py-3 text-ink"
        />
      </label>
      <PasswordField
        name="password"
        label="New password"
        show={showPassword}
        onToggle={() => setShowPassword((value) => !value)}
        onChange={setPasswordValue}
      />
      <PasswordField
        name="confirm"
        label="Confirm new password"
        show={showConfirm}
        onToggle={() => setShowConfirm((value) => !value)}
      />
      <p className="text-xs text-ivory/70">
        Use at least 8 characters. You can show each field to check they match. After you save, your browser may offer to
        remember this password.
      </p>
      <button type="submit" disabled={pending || state.saved} className="btn inline-flex min-h-12 justify-center disabled:opacity-60">
        {pending || state.saved ? "Saving…" : "Save password and continue"}
      </button>
    </form>
  )
}
