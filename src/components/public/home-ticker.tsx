export function HomeTicker() {
  const phrase = "TWO DAYS ✦ ONE SUMMIT ✦ A DISTRICT UNITED"
  const loop = Array.from({ length: 8 }, (_, index) => (
    <span key={index} className="px-8 text-sm font-semibold tracking-[0.28em] text-ivory uppercase">
      {phrase}
    </span>
  ))
  return (
    <section className="overflow-hidden bg-cranberry" aria-label="Summit refrain">
      <div className="flex h-14 items-center">
        <div className="ticker-track">
          <div className="flex shrink-0 items-center">{loop}</div>
          <div className="flex shrink-0 items-center" aria-hidden="true">{loop}</div>
        </div>
      </div>
    </section>
  )
}
