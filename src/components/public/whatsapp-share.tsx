"use client"

import { whatsAppShareUrl } from "@/domain/experience"

export function WhatsAppShareButton({
  url,
  message,
  className = "btn-ghost flex min-h-12 w-full items-center justify-center text-base",
  label = "Share on WhatsApp",
}: {
  url: string
  message?: string
  className?: string
  label?: string
}) {
  const text = message ?? url
  return (
    <a href={whatsAppShareUrl(text)} className={className} rel="noreferrer" target="_blank">
      {label}
    </a>
  )
}
