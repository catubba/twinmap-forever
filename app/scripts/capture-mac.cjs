// Run from app/ with npm run probe:mac. This opens only a synthetic window.
const { app, BrowserWindow } = require('electron')
const { existsSync, mkdtempSync, realpathSync } = require('node:fs')
const { registerHooks } = require('node:module')
const { join } = require('node:path')
const { tmpdir } = require('node:os')
const { setTimeout: sleep } = require('node:timers/promises')
const assert = require('node:assert/strict')
const { narrow } = require('../src/shared/strips.fixture.json')

// Electron treats the script's directory as the app root when invoked directly.
app.setAppPath(join(__dirname, '..'))
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && existsSync(new URL(specifier + '.ts', context.parentURL))) {
      return next(specifier + '.ts', context)
    }
    return next(specifier, context)
  },
})
const capture = require('../src/main/capture-darwin.ts')
const { decodeRow } = require('../src/shared/strip.ts')
const profile = mkdtempSync(join(tmpdir(), 'twinmap-probe-'))
for (const key of ['userData', 'sessionData', 'logs']) app.setPath(key, profile)

const title = 'Twinmap capture probe'
const started = performance.now()
console.log(`CGPreflightScreenCaptureAccess: ${capture.captureAllowed()}`)

async function until(read, problem = 'nothing read') {
  for (const deadline = performance.now() + 5000; performance.now() < deadline; await sleep(15)) {
    const got = read()
    if (got) return got
  }
  throw new Error(problem)
}

async function probe() {
  process.env.TWINMAP_CAPTURE_TEST_PROGRAM = realpathSync(process.execPath)
  const window = new BrowserWindow({ title, width: 900, height: 160, useContentSize: true })
  await window.loadURL('data:text/html,' + encodeURIComponent(`<!doctype html><title>${title}</title>
    <style>body {margin:0} canvas {display:block;width:100vw;height:100vh}</style><canvas></canvas>
    <script>
    const canvas = document.querySelector('canvas')
    canvas.width = innerWidth * devicePixelRatio
    canvas.height = innerHeight * devicePixelRatio
    const ctx = canvas.getContext('2d', { alpha: false })
    ctx.fillStyle = '#804020'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const strip = ctx.createImageData(canvas.width, 1)
    const cells = ${JSON.stringify(narrow[0])}
    for (let i = 0; i < canvas.width; i++) {
      const v = Number(cells[i] || 0)
      strip.data.set([v & 4 ? 255 : 0, v & 2 ? 255 : 0, v & 1 ? 255 : 0, 255], i * 4)
    }
    ctx.putImageData(strip, 0, 0)
    ctx.fillStyle = '#00ff00'
    ctx.fillRect(0, canvas.height - 1, canvas.width, 1)
    // Something always moves in the game: without it ScreenCaptureKit may send no frame after a change of what it captures.
    let on = false
    setInterval(() => {
      ctx.fillStyle = (on = !on) ? '#804020' : '#804021'
      for (const [x, y] of [[canvas.width / 2, 8], [canvas.width / 2, canvas.height - 8], [8, canvas.height / 2], [canvas.width - 8, canvas.height / 2]]) ctx.fillRect(x, y, 2, 2)
    }, 16)
    </script>`))
  const deadline = performance.now() + 5000
  let id = null, row = null
  while (performance.now() < deadline) {
    id ??= capture.findGameWindow()
    if (id !== null) row = capture.readRow(id)
    if (row && decodeRow(row).kind === 'block') break
    await sleep(50)
  }
  if (id === null) throw new Error('CGWindowListCopyWindowInfo did not expose the visible probe window to the program matcher')
  console.log(`window ${id}, executable: ${capture.programOf(id)}, state: ${capture.windowState(id)}`)
  if (!row) throw new Error(capture.captureAllowed()
    ? 'ScreenCaptureKit provided no frame within 5 seconds'
    : 'Allow Twinmap under System Settings > Privacy & Security > Screen & System Audio Recording')
  console.log(`first frame: ${(performance.now() - started).toFixed(1)} ms after startup`)
  const decoded = decodeRow(row)
  console.log(`decoded strip: ${JSON.stringify(decoded)}`)
  assert.equal(decoded.kind, 'block')
  assert.equal(capture.windowState(id), 'open')

  const time = []
  let missed = 0
  for (let i = 0; i < 120; i++) {
    const before = performance.now()
    const top = capture.readRow(id)
    const elapsed = performance.now() - before
    if (top) time.push(elapsed)
    else missed++
    await sleep(15)
  }
  time.sort((a, b) => a - b)
  assert.ok(time.length, 'no rows returned during the timing run')
  console.log(`row reads (${time.length}/120, ${missed} missed): median ${time[Math.floor(time.length * 0.5)].toFixed(3)} ms, p95 ${time[Math.floor(time.length * 0.95)].toFixed(3)} ms`)

  // The reads above narrowed the capture to the top edge: the others are not captured any more.
  assert.equal(capture.readRow(id, 'bottom'), null, 'the whole window is still captured')
  assert.equal(decodeRow(await until(() => capture.readRow(id))).kind, 'block')
  // A picture is asked for at the first reading and there at a later one.
  const box = await until(() => capture.readRect(id, 8, 8, 1, 1, true), 'no picture of a rectangle')
  // Each other edge from a new start, read while the whole window is captured and then alone.
  const edges = {}
  for (const edge of ['bottom', 'left', 'right']) {
    capture.stopCapture()
    const wide = await until(() => capture.readRow(id, edge), `the ${edge} edge gave nothing`)
    for (let i = 0; i < 60; i++) capture.readRow(id, edge), await sleep(15)
    assert.equal(capture.readRow(id, 'top'), null, `the whole window is still captured beside the ${edge} edge`)
    edges[edge] = await until(() => capture.readRow(id, edge), `the ${edge} edge alone gave nothing`)
    assert.equal(edges[edge].length, wide.length)
    const middle = (wide.length >> 3) * 4
    assert.deepEqual([...edges[edge].subarray(middle, middle + 3)], [...wide.subarray(middle, middle + 3)], `the ${edge} edge alone is not the ${edge} edge of the window`)
    console.log(`${edge} edge: ${wide.length >> 2} pixels, the same alone`)
  }
  const { bottom } = edges
  const sample = (bottom.length >> 3) * 4 // away from the window's rounded bottom corners
  const bottomRgb = [...bottom.subarray(sample, sample + 3)]
  console.log(`top BGRA: ${[...row.subarray(0, 24)]}\nbottom BGR: ${bottomRgb}\ninterior RGB: ${[...box.rgb]}`)
  // The screen's color profile moves the colors: pure green comes as 68, 255, 57 on a Studio Display.
  const near = (got, wanted, by) => assert.ok(got.every((v, i) => Math.abs(v - wanted[i]) <= by), `${got} is not ${wanted}`)
  near(bottomRgb, [0, 255, 0], 90)
  near([...box.rgb], [128, 64, 32], 20)
  assert.equal(capture.showsOnly(id, 8, 8, 1), true)
  assert.equal(capture.showsOnly(id, -1, 0, 1), false)
}

app.whenReady().then(probe).then(
  () => { capture.stopCapture(); app.quit() },
  (error) => { console.error(error.message); capture.stopCapture(); app.exit(1) },
)
