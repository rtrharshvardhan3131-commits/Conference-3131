import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import { join } from "node:path"

export const alt = "The SOVEREIGN Summit. 13–14 Feb 2027. Rotaract District 3131."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

async function logoDataUrl() {
  "use cache"
  try {
    const bytes = await readFile(join(process.cwd(), "public/images/sovereign-summit-logo.png"))
    return `data:image/png;base64,${bytes.toString("base64")}`
  } catch {
    return null
  }
}

export default async function OpenGraphImage() {
  const logoSrc = await logoDataUrl()

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 28,
          background: "#0b1220",
          color: "#f6f1e7",
          padding: 48,
        }}
      >
        {logoSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoSrc} width={220} height={220} alt="" style={{ borderRadius: 999 }} />
        ) : null}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: -1 }}>SOVEREIGN Summit</div>
          <div style={{ marginTop: 16, fontSize: 36, color: "#c6a36b" }}>13–14 Feb 2027</div>
          <div style={{ marginTop: 10, fontSize: 24, color: "rgba(246,241,231,0.75)" }}>Rotaract District 3131</div>
        </div>
      </div>
    ),
    { ...size },
  )
}
