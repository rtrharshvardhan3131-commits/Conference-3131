const notices: Record<string, string> = {
  "payment-verified": "Payment marked as verified. The registration is now confirmed.",
  "already-verified": "This payment was already verified.",
}

export function AdminNotice({ notice }: { notice?: string | null }) {
  if (!notice || !notices[notice]) return null
  return (
    <p
      role="status"
      aria-live="polite"
      className="mt-6 border border-gold/40 bg-gold/15 px-4 py-3 text-sm font-semibold text-navy"
    >
      {notices[notice]}
    </p>
  )
}
