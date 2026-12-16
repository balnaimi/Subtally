#!/usr/bin/env node
/**
 * Renders the Subtally app icon from its SVG source into every asset the app
 * and installers need. The SVG keeps a transparent background; only the tally
 * mark is painted.
 *
 * Produces:
 *   build/icon.png + build/icons/<size>.png  Linux / Electron window icon
 *   build/icon.ico                           Windows installer
 *   build/icon.icns                          macOS bundle
 *   src/renderer/public/app-icon.png         renderer / favicon fallback
 *
 * Usage: npm run gen:icon
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const root = join(import.meta.dirname, '..')
const source = readFileSync(join(root, 'build/icon.svg'))
const SIZES = [16, 32, 48, 64, 128, 256, 512, 1024]
const images = new Map()

async function render(size) {
  const png = await sharp(source, { density: 1024 })
    .resize(size, size, { fit: 'contain' })
    .png()
    .toBuffer()
  images.set(size, png)
  return png
}

/** Windows ICO container with PNG-compressed entries (supported since Vista). */
function buildIco(entries) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(entries.length, 4)
  const directory = Buffer.alloc(16 * entries.length)
  let offset = 6 + directory.length
  entries.forEach(({ size, png }, index) => {
    const at = index * 16
    directory.writeUInt8(size >= 256 ? 0 : size, at)
    directory.writeUInt8(size >= 256 ? 0 : size, at + 1)
    directory.writeUInt8(0, at + 2)
    directory.writeUInt8(0, at + 3)
    directory.writeUInt16LE(1, at + 4)
    directory.writeUInt16LE(32, at + 6)
    directory.writeUInt32LE(png.length, at + 8)
    directory.writeUInt32LE(offset, at + 12)
    offset += png.length
  })
  return Buffer.concat([header, directory, ...entries.map((entry) => entry.png)])
}

/** Apple ICNS container with PNG-backed icon types. */
function buildIcns(entries) {
  const chunks = entries.map(({ type, png }) => {
    const header = Buffer.alloc(8)
    header.write(type, 0, 4, 'ascii')
    header.writeUInt32BE(png.length + 8, 4)
    return Buffer.concat([header, png])
  })
  const body = Buffer.concat(chunks)
  const header = Buffer.alloc(8)
  header.write('icns', 0, 4, 'ascii')
  header.writeUInt32BE(body.length + 8, 4)
  return Buffer.concat([header, body])
}

mkdirSync(join(root, 'build/icons'), { recursive: true })
mkdirSync(join(root, 'src/renderer/public'), { recursive: true })
for (const size of SIZES) {
  const png = await render(size)
  writeFileSync(join(root, 'build/icons', `${size}x${size}.png`), png)
}
writeFileSync(join(root, 'build/icon.png'), images.get(1024))
writeFileSync(join(root, 'src/renderer/public/app-icon.png'), images.get(512))

writeFileSync(
  join(root, 'build/icon.ico'),
  buildIco([16, 32, 48, 64, 128, 256].map((size) => ({ size, png: images.get(size) })))
)
writeFileSync(
  join(root, 'build/icon.icns'),
  buildIcns(
    [
      ['icp4', 16],
      ['icp5', 32],
      ['icp6', 64],
      ['ic07', 128],
      ['ic08', 256],
      ['ic09', 512],
      ['ic10', 1024]
    ].map(([type, size]) => ({ type, png: images.get(size) }))
  )
)
console.log(`Generated icon assets in ${SIZES.length} sizes (PNG, ICO, ICNS)`)
