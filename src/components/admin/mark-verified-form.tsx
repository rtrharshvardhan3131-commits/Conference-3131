"use client"

import { useFormStatus } from "react-dom"
import { approveManualPayment } from "@/app/actions/admin"

function VerifySubmitButton({
  label,
  className,
}: {
  label: string
  className: string
}) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={`${className} disabled:cursor-wait disabled:opacity-70`}>
      {pending ? (
        <span className="inline-flex items-center gap-2">
          <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
          Verifying…
        </span>
      ) : (
        label
      )}
    </button>
  )
}

export function MarkVerifiedForm({
  paymentId,
  returnTo,
  label = "Mark verified",
  className = "inline-flex min-h-11 items-center border border-navy px-3 font-semibold",
  formClassName,
}: {
  paymentId: string
  returnTo: string
  label?: string
  className?: string
  formClassName?: string
}) {
  return (
    <form action={approveManualPayment} className={formClassName}>
      <input type="hidden" name="payment_id" value={paymentId} />
      <input type="hidden" name="return_to" value={returnTo} />
      <VerifySubmitButton label={label} className={className} />
      <PendingHint />
    </form>
  )
}

function PendingHint() {
  const { pending } = useFormStatus()
  if (!pending) return null
  return (
    <p className="mt-2 text-sm text-slate" aria-live="polite">
      Marking this payment as verified. Please wait…
    </p>
  )
}
