// Prueba de una sala privada con el cliente real. La prueba de carga siempre es local.
import { chromium } from 'playwright'
import { host } from '../online/local.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const deployed = process.argv.includes('--publicado')
const server = deployed ? null : host(5282)
const base = deployed ? 'https://buenos-aires-3d-dun.vercel.app/' : 'http://127.0.0.1:5282/'
const headers = JSON.parse(readFileSync('web-release/vercel.json', 'utf8')).headers[0].headers
server?.prependListener('request', (_req, res) => {
  for (const { key, value } of headers) res.setHeader(key, value)
})
const errors = []
let browser
let audioVecino = 0
try {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--ignore-gpu-blocklist',
      '--enable-webgl',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  })
  async function open(url) {
    const p = await browser.newPage({ viewport: { width: 932, height: 524 } })
    p.on('response', r => {
      if (r.url().endsWith('-agua.mp3') && r.ok() && r.headers()['content-type']?.startsWith('audio/')) audioVecino++
    })
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 135)))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().split('#')[0].slice(0, 135))
    })
    let frames = 0
    p.on('websocket', (ws) => ws.on('framereceived', () => frames++))
    const res = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 75000 })
    for (const { key, value } of headers) assert.equal(await res.headerValue(key), value, key)
    await p.waitForSelector('#loading', { state: 'detached', timeout: 160000 })
    assert.equal(await p.evaluate(() => typeof window.demo), 'undefined')
    assert.match(await p.title(), /^BAGAME/)
    return { p, count: () => frames }
  }
  const first = await open(base + '?liviano')
  const a = first.p
  await a.keyboard.press('n')
  await a.fill('#apodo', 'Porteño QA')
  await a.click('#crearSala')
  await a.waitForFunction(() => document.querySelectorAll('#socios>div').length === 1, null, { timeout: 21000 })
  const invite = await a.inputValue('#linkSala')
  assert.ok(invite.startsWith(base + '?liviano#sala='))
  const other = await open(invite)
  const b = other.p
  for (const p of [a, b])
    await p.waitForFunction(() => document.querySelectorAll('#socios>div').length === 2, null, {
      timeout: 22000,
    })
  assert.ok((await b.locator('#socios').textContent()).includes('Porteño QA'))
  if (!(await b.locator('#salirSala').isVisible())) await b.keyboard.press('n')
  await b.click('#salirSala')
  await a.waitForFunction(() => document.querySelectorAll('#socios>div').length === 1, null, { timeout: 18000 })
  await a.click('#salirSala')
  console.log('Sala, invitación y salida OK. Respuestas WebSocket:', first.count(), other.count())
  assert.ok(first.count() > 0 && other.count() > 0)
  if (await a.locator('#crearSala').isVisible()) await a.keyboard.press('Escape')
  await a.keyboard.press('j')
  await a.locator('[data-scene="agua"]').click({timeout:8000})
  await a.locator('#streetPanel').waitFor({state:'hidden', timeout:6000})
  await a.waitForLoadState('load')
  await a.waitForTimeout(2000)
  assert.ok(audioVecino > 0, 'audio publicado del vecino')
  console.log('OK · evento del vecino y audio servido desde el mismo sitio')
  assert.deepEqual(errors, [])
  console.log('OK · BAGAME, cabeceras y dos navegadores sin interfaz de diagnóstico')
} finally {
  if (errors.length) console.log(errors.slice(0, 3))
  await browser?.close()
  server?.close()
}
