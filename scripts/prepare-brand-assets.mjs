import { mkdir, copyFile } from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"

const root = path.resolve(import.meta.dirname, "..")
const outDir = path.join(root, "public", "images")
const assets = path.join(root, "..", ".cursor", "projects", "c-Users-Hobbit-Conference", "assets")

const reignSource = path.join(
  assets,
  "Reign_Logo_Color_Horizontal__2_-cf21a1e7-1cbb-46d5-be77-c128df5e76e8.png",
)
const districtSource = path.join(
  assets,
  "Rotaract_District_Cranberry_MBS_Regular_Logo__4_-081f0627-8853-4dc7-9e8c-517122bd3530.png",
)

await mkdir(outDir, { recursive: true })

const reign = sharp(reignSource).ensureAlpha()
const reignMeta = await reign.metadata()
const reignWidth = reignMeta.width ?? 1942
const reignHeight = reignMeta.height ?? 795
await reign.clone().png().toFile(path.join(outDir, "reign-logo.png"))

const emblemWidth = Math.min(790, reignWidth)
await reign
  .clone()
  .extract({ left: 0, top: 0, width: emblemWidth, height: reignHeight })
  .png()
  .toFile(path.join(outDir, "reign-emblem.png"))

const district = sharp(districtSource).ensureAlpha()
const trimmed = await district.trim({ threshold: 8 }).png().toBuffer({ resolveWithObject: true })
const targetWidth = 807
const targetHeight = Math.round((trimmed.info.height / trimmed.info.width) * targetWidth)
await sharp(trimmed.data)
  .resize(targetWidth, targetHeight, { fit: "inside" })
  .png()
  .toFile(path.join(outDir, "rotaract-district-3131.png"))

console.log(
  JSON.stringify(
    {
      reign: { width: reignWidth, height: reignHeight },
      emblem: { width: emblemWidth, height: reignHeight },
      district: { width: targetWidth, height: targetHeight, trimmedFrom: trimmed.info },
    },
    null,
    2,
  ),
)

// Keep a copy of the raw district source for reference only if needed later.
await copyFile(districtSource, path.join(outDir, "rotaract-district-3131-source.png")).catch(() => {})
