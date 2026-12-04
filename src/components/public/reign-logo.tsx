import Image from "next/image"

const LOGO = {
  src: "/images/sovereign-summit-logo.png",
  alt: "The SOVEREIGN Summit. Rotaract District 3131. RIY 2026–27.",
  width: 1600,
  height: 1600,
} as const

/** Official circular conference logo. */
export function ReignLogo({
  className,
  priority = false,
}: {
  className?: string
  priority?: boolean
}) {
  return (
    <Image
      src={LOGO.src}
      alt={LOGO.alt}
      width={LOGO.width}
      height={LOGO.height}
      priority={priority}
      sizes="(max-width: 768px) 80vw, 420px"
      className={className ?? "h-auto w-full"}
    />
  )
}

/** Same official mark for emblem-sized placements (hero portal, etc.). */
export function ReignEmblem({
  className,
  priority = false,
}: {
  className?: string
  priority?: boolean
}) {
  return (
    <Image
      src={LOGO.src}
      alt=""
      width={LOGO.width}
      height={LOGO.height}
      priority={priority}
      sizes="(max-width: 768px) 70vw, 360px"
      className={className ?? "h-auto w-[88%] object-contain"}
      aria-hidden="true"
    />
  )
}

export function SovereignSummitLogo({
  className,
  priority = false,
}: {
  className?: string
  priority?: boolean
}) {
  return <ReignLogo className={className} priority={priority} />
}
