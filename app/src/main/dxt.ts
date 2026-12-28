// Pictures packed as DXT1, for the graphics card to keep them in an eighth of the room: those the app paints itself (characters.ts).

/** Two colours of a block of 4 x 4 pixels, as far apart as its colours go, and which of the four between them each pixel is. rgba: four bytes a pixel, the fourth not read. */
function block(rgba: Uint8Array, width: number, height: number, bx: number, by: number, out: DataView, at: number): void {
  const px = PIXELS
  let r = 0, g = 0, b = 0
  for (let i = 0; i < 16; i++) {
    const o = (Math.min(height - 1, by + (i >> 2)) * width + Math.min(width - 1, bx + (i & 3))) * 4
    r += px[i * 3] = rgba[o]!
    g += px[i * 3 + 1] = rgba[o + 1]!
    b += px[i * 3 + 2] = rgba[o + 2]!
  }
  ;((r /= 16), (g /= 16), (b /= 16))
  // the line the colours lie along: the direction they differ the most in
  let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0
  for (let i = 0; i < 48; i += 3) {
    const x = px[i]! - r, y = px[i + 1]! - g, z = px[i + 2]! - b
    ;((rr += x * x), (rg += x * y), (rb += x * z), (gg += y * y), (gb += y * z), (bb += z * z))
  }
  let x = rr + rg + rb, y = rg + gg + gb, z = rb + gb + bb
  if (Math.abs(x) + Math.abs(y) + Math.abs(z) < 1e-6) ((x = rr), (y = gg), (z = bb)) // they cancel out: any of the three will do
  for (let k = 0; k < 4; k++) {
    const long = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) || 1, u = x / long, v = y / long, w = z / long
    ;((x = rr * u + rg * v + rb * w), (y = rg * u + gg * v + gb * w), (z = rb * u + gb * v + bb * w))
  }
  const long = Math.hypot(x, y, z) || 1
  ;((x /= long), (y /= long), (z /= long))
  let low = Infinity, high = -Infinity
  for (let i = 0; i < 48; i += 3) {
    const t = (px[i]! - r) * x + (px[i + 1]! - g) * y + (px[i + 2]! - b) * z
    if (t < low) low = t
    if (t > high) high = t
  }
  // a little inside the ends: the few pixels there lose less than the many between win
  const inset = (high - low) / 32
  ;((low += inset), (high -= inset))
  const to5 = (n: number, most: number): number => Math.max(0, Math.min(most, Math.round((n * most) / 255)))
  const pack = (t: number): number => (to5(r + x * t, 31) << 11) | (to5(g + y * t, 63) << 5) | to5(b + z * t, 31)
  let c0 = pack(high), c1 = pack(low)
  // the first above the second means four colours, none see-through
  if (c0 < c1) [c0, c1] = [c1, c0]
  out.setUint16(at, c0, true)
  out.setUint16(at + 2, c1, true)
  let which = 0
  if (c0 !== c1) {
    const r0 = ((c0 >> 11) * 255) / 31, g0 = (((c0 >> 5) & 63) * 255) / 63, b0 = ((c0 & 31) * 255) / 31, dr = ((c1 >> 11) * 255) / 31 - r0, dg = (((c1 >> 5) & 63) * 255) / 63 - g0, db = ((c1 & 31) * 255) / 31 - b0, square = dr * dr + dg * dg + db * db
    for (let i = 0; i < 16; i++) {
      const t = ((px[i * 3]! - r0) * dr + (px[i * 3 + 1]! - g0) * dg + (px[i * 3 + 2]! - b0) * db) / square
      which |= (t < 1 / 6 ? 0 : t < 0.5 ? 2 : t < 5 / 6 ? 3 : 1) << (i * 2)
    }
  }
  out.setUint32(at + 4, which >>> 0, true)
}
const PIXELS = new Float64Array(48)

/** A picture without transparency (four bytes a pixel) as DXT1, with its smaller and smaller copies: the file of a texture of the 3D view (makeTexture in buildings.ts), and how many levels it has. */
export function dxt1Levels(rgba: Uint8Array, width: number, height: number): { bytes: Buffer; levels: number } {
  const parts: Buffer[] = []
  for (;;) {
    const data = Buffer.alloc(Math.ceil(width / 4) * Math.ceil(height / 4) * 8), view = new DataView(data.buffer, data.byteOffset)
    let at = 0
    for (let y = 0; y < height; y += 4) for (let x = 0; x < width; x += 4, at += 8) block(rgba, width, height, x, y, view, at)
    parts.push(Buffer.from(new Uint32Array([width, height, data.length]).buffer), data)
    if (width === 1 && height === 1) break
    // the mean of each 2 x 2
    const w = Math.max(1, width >> 1), h = Math.max(1, height >> 1), half = new Uint8Array(w * h * 4), right = width > 1 ? 4 : 0, down = height > 1 ? width * 4 : 0
    for (let y = 0, o = 0; y < h; y++)
      for (let x = 0; x < w; x++, o += 4) {
        const i = (y * 2 * width + x * 2) * 4
        for (let c = 0; c < 3; c++) half[o + c] = (rgba[i + c]! + rgba[i + c + right]! + rgba[i + c + down]! + rgba[i + c + right + down]! + 2) >> 2
      }
    ;((width = w), (height = h), (rgba = half))
  }
  return { bytes: Buffer.concat([Buffer.from(new Uint32Array([parts.length / 2]).buffer), ...parts]), levels: parts.length / 2 }
}
