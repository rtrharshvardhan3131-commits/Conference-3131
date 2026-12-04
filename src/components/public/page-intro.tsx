export function PageIntro({ eyebrow, title, summary }: { eyebrow: string; title: string; summary?: string }) {
  return (
    <section className="w-full max-w-full border-b border-[rgb(198_163_107_/_.25)] text-ivory">
      <div className="gateway-pad py-9 md:py-11">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display mt-2 max-w-3xl text-[clamp(1.9rem,3.4vw,2.85rem)] text-ivory">{title}</h1>
        <div className="section-rule" aria-hidden="true" />
        {summary ? <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ivory/75 md:text-[0.95rem]">{summary}</p> : null}
      </div>
    </section>
  )
}
