"use client"

import Image from "next/image"
import { useEffect, useEffectEvent, useRef, useState } from "react"
import { previousConferences } from "@/content/previous-conferences"

const INTERVAL_MS = 4800

export function HomeMemoriesSlider() {
  const slides = previousConferences
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduceMotion = useRef(false)
  const total = slides.length

  const goTo = useEffectEvent((next: number) => {
    setIndex(((next % total) + total) % total)
  })

  useEffect(() => {
    reduceMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  }, [])

  useEffect(() => {
    if (paused || reduceMotion.current || total < 2) return
    const id = window.setInterval(() => goTo(index + 1), INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [index, paused, total])

  const current = slides[index]

  return (
    <section
      className="py-11 md:py-14"
      aria-roledescription="carousel"
      aria-label="Previous district conferences"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false)
      }}
    >
      <div className="gateway-pad">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">From the district</p>
            <h2 className="section-title mt-2">Previous conferences</h2>
            <div className="section-rule" aria-hidden="true" />
            <p className="mt-3 max-w-xl text-sm text-ivory/70">
              Moments from earlier Rotaract District 3131 conferences.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-ghost min-h-10 min-w-10 px-0 text-sm"
              aria-label="Previous photo"
              onClick={() => goTo(index - 1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="btn-ghost min-h-10 min-w-10 px-0 text-sm"
              aria-label="Next photo"
              onClick={() => goTo(index + 1)}
            >
              ›
            </button>
          </div>
        </div>
      </div>

      <div className="relative mt-6 overflow-hidden border-y border-[rgb(198_163_107_/_.25)] bg-panel">
        <div
          className="flex w-full"
          style={{
            transform: `translate3d(-${index * 100}%, 0, 0)`,
            transition: reduceMotion.current ? undefined : "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {slides.map((slide, slideIndex) => (
            <figure
              key={slide.id}
              className="relative m-0 h-[220px] w-full min-w-full shrink-0 grow-0 basis-full sm:h-[280px] md:h-[340px] lg:h-[380px]"
              aria-hidden={slideIndex !== index}
            >
              <Image
                src={slide.src}
                alt={`${slide.title}: ${slide.detail}`}
                width={slide.width}
                height={slide.height}
                sizes="100vw"
                className="h-full w-full object-cover object-center"
                priority={slideIndex === 0}
              />
            </figure>
          ))}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy via-navy/55 to-transparent px-5 pb-5 pt-16 md:px-8 md:pb-6">
          <p className="text-[0.62rem] tracking-[0.16em] text-gold uppercase">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </p>
          <p className="mt-1 font-serif text-xl text-ivory md:text-2xl">{current.title}</p>
          <p className="mt-0.5 text-sm text-ivory/75">{current.detail}</p>
        </div>
      </div>

      <div className="gateway-pad mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Choose a photo">
        {slides.map((slide, slideIndex) => (
          <button
            key={slide.id}
            type="button"
            role="tab"
            aria-selected={slideIndex === index}
            aria-label={`${slide.title}: ${slide.detail}`}
            className={`h-1.5 min-w-8 transition-colors ${
              slideIndex === index ? "bg-cranberry-bright" : "bg-ivory/25 hover:bg-ivory/45"
            }`}
            onClick={() => goTo(slideIndex)}
          />
        ))}
      </div>
    </section>
  )
}
