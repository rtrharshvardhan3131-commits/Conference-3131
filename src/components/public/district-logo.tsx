import Image from "next/image"

export function DistrictLogo({ className, priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/images/district-3131-logo.png"
      alt="Rotaract District 3131"
      width={807}
      height={283}
      priority={priority}
      sizes="(max-width: 1024px) 160px, 220px"
      className={className ?? "h-[52px] w-auto max-w-full"}
      style={{ width: "auto", maxWidth: "100%" }}
    />
  )
}
