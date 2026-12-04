import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import { join } from "node:path"

export const alt = "The SOVEREIGN Summit. Rotaract District 3131. 13–14 February 2027."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function OpenGraphImage() {
  let logoSrc: string | null = null
  try {
    const bytes = await readFile(join(process.cwd(), "public/images/sovereign-summit-logo.png"))
    logoSrc = `data:image/png;base64,${bytes.toString("base64")}`
  } catch {
    logoSrc = null
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0b1220",
          color: "#f6f1e7",
          padding: "64px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 24, letterSpacing: 5, color: "#c6a36b" }}>ROTARACT DISTRICT 3131</div>
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoSrc} width={120} height={120} alt="" style={{ borderRadius: 999 }} />
          ) : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 28, color: "#c6a36b", fontStyle: "italic" }}>The</div>
          <div style={{ fontSize: 72, lineHeight: 1, fontWeight: 600 }}>SOVEREIGN Summit</div>
          <div style={{ marginTop: 20, fontSize: 30, color: "rgba(246,241,231,0.85)" }}>
            Two Days. One Summit. A District United.
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#c6a36b" }}>
          <div>13–14 February 2027</div>
          <div>RIY 2026–27</div>
        </div>
      </div>
    ),
    { ...size },
  )
}
