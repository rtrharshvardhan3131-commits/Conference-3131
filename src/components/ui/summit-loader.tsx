import { ReignLogo } from "@/components/public/reign-logo"

export function SummitLoader({
  label = "Loading",
  fullscreen = false,
  className = "",
}: {
  label?: string
  fullscreen?: boolean
  className?: string
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 ${
        fullscreen ? "min-h-[70dvh] w-full" : "min-h-[12rem] w-full py-10"
      } ${className}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      <div className="summit-loader-glow relative flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32">
        <div className="summit-loader-bounce relative h-[88%] w-[88%]">
          <ReignLogo priority className="h-full w-full object-contain" />
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  )
}
