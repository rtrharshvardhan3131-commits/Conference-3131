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
      className={`summit-loader flex flex-col items-center justify-center gap-6 ${
        fullscreen ? "min-h-[100dvh] w-full" : "min-h-[14rem] w-full py-12"
      } ${className}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      <div className="summit-loader-mark relative flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32">
        <span className="summit-loader-ring" aria-hidden />
        <span className="summit-loader-ring summit-loader-ring-delay" aria-hidden />
        <div className="summit-loader-logo relative z-10 h-[58%] w-[58%]">
          <ReignLogo priority className="h-full w-full object-contain" />
        </div>
      </div>
      <div className="grid justify-items-center gap-2 px-6 text-center">
        <p className="text-[0.68rem] font-semibold tracking-[0.28em] text-gold uppercase">The SOVEREIGN Summit</p>
        <span className="h-px w-10 bg-gradient-to-r from-transparent via-gold to-transparent" aria-hidden />
        <p className="font-serif text-lg text-navy/85">{label}</p>
      </div>
    </div>
  )
}
