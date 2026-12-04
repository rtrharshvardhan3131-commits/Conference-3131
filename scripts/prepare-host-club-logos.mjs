/**
 * Build transparent 1600×400 host-club logos from source assets.
 * Sources: agent assets for Aundh / Nigdi / Bavdhan; Downloads PDF for DIMBHA.
 */
import { mkdir, access } from "node:fs/promises"
import path from "node:path"
import { execFileSync } from "node:child_process"
import sharp from "sharp"

const root = path.resolve(import.meta.dirname, "..")
const outDir = path.join(root, "public", "images", "host-clubs")
const tmpDir = path.join(root, "tmp-host-logos")
const assets = path.join(
  root,
  "..",
  ".grok",
  "agent-host-daemon",
  "projects",
  "C-Users-Hobbit-Conference",
  "assets",
)

const CANVAS_W = 1600
const CANVAS_H = 400
const PAD = 24

const sources = [
  {
    id: "aundh-smartcity",
    file: path.join(assets, "Rotaract_Logo_EN21_DynamicSize_FontUpdate__3_-e3cdfcdb-b491-4568-bf4c-e59ccd652ae4.png"),
    bg: "black",
  },
  {
    id: "nigdi-pune",
    file: path.join(assets, "WhatsApp_Image_2026-12-03_at_17.28.01-c561be25-86c1-4e94-88a5-e0615b5ab9db.jpg"),
    bg: "white",
  },
  {
    id: "bavdhan-pioneers",
    file: path.join(assets, "WhatsApp_Image_2026-12-04_at_14.01.38-5bae28d8-0b11-4432-9a54-623aae432823.jpg"),
    bg: "white",
  },
]

async function clearBackground(inputPath, bg) {
  const { data, info } = await sharp(inputPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const out = Buffer.from(data)
  for (let i = 0; i < out.length; i += 4) {
    const r = out[i]
    const g = out[i + 1]
    const b = out[i + 2]
    const a = out[i + 3]
    if (bg === "black") {
      if (r < 28 && g < 28 && b < 28) out[i + 3] = 0
    } else if (r > 248 && g > 248 && b > 248) {
      out[i + 3] = 0
    } else if (r > 235 && g > 235 && b > 235) {
      const whiteness = Math.min(r, g, b)
      out[i + 3] = Math.round(a * ((255 - whiteness) / (255 - 235)))
    }
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ threshold: 8 })
    .png()
    .toBuffer()
}

async function fitToCanvas(buf) {
  const fitted = await sharp(buf)
    .resize(CANVAS_W - PAD * 2, CANVAS_H - PAD * 2, { fit: "inside" })
    .png()
    .toBuffer({ resolveWithObject: true })
  const left = Math.round((CANVAS_W - fitted.info.width) / 2)
  const top = Math.round((CANVAS_H - fitted.info.height) / 2)
  return sharp({
    create: { width: CANVAS_W, height: CANVAS_H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: fitted.data, left, top }])
    .png()
}

await mkdir(outDir, { recursive: true })
await mkdir(tmpDir, { recursive: true })

for (const source of sources) {
  await access(source.file)
  const cleared = await clearBackground(source.file, source.bg)
  await fitToCanvas(cleared).then((img) => img.toFile(path.join(outDir, `${source.id}.png`)))
}

const pdfPath = path.join(process.env.USERPROFILE || "", "Downloads", "Rotaract Logo_EN21_DynamicSize_FontUpdate.pdf")
const dimbhaRender = path.join(tmpDir, "dimbha-pdfium.png")
try {
  await access(pdfPath)
  execFileSync(
    "python",
    [
      "-c",
      `import pypdfium2 as pdfium; pil=pdfium.PdfDocument(r'''${pdfPath}''')[0].render(scale=4).to_pil(); pil.save(r'''${dimbhaRender}''')`,
    ],
    { stdio: "inherit" },
  )
  const cleared = await clearBackground(dimbhaRender, "white")
  await fitToCanvas(cleared).then((img) => img.toFile(path.join(outDir, "dimbha-institute.png")))
} catch (error) {
  console.warn("DIMBHA PDF render skipped:", error.message || error)
}

console.log(JSON.stringify({ outDir, canvas: `${CANVAS_W}x${CANVAS_H}` }, null, 2))
