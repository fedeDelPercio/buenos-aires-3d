import { chromium } from 'playwright'
import { host } from '../online/local.mjs'

// Uses the real room service in both modes. The local route needs build:web.
const site = process.env.BA_SITE ? null : host()
const base = process.env.BA_SITE || 'http://127.0.0.1:5277/'
const tag = process.env.BA_SITE ? 'web' : 'local'

const pages = [],
  errors = []

const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: [
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
  ],
})
const shot = (page, name) =>
  page.screenshot({ path: 'qa/zombis-duo-' + tag + '-' + name + '.jpg', timeout: 60000, quality: 93 })
const until = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 115000 })
const state = (page) =>
  page.evaluate(() => {
    const { pulso, online, p, state } = demo
    const { z, sim } = pulso
    const { stage, mission, leader, level, wave, kills, bites, out } = z.status
    return {
      uid: state.uid,
      transport: online.status.transport,
      fps: Math.round(state.fps),
      mode: state.mode,
      drive: p.drive,
      ride: p.shared?.uid,
      hp: z.status.carHP,
      stage,
      mission,
      leader,
      level,
      wave,
      kills,
      bites,
      out,
      shots: sim.sequence,
      slot: sim.slot,
      player: [p.x, p.z],
      friend: p.friends?.map((q) => [q.uid, q.x, q.z, q.pulse?.mission]),
      horde: z.list
        .slice(0, 6)
        .map((q) => [q.id, q.x.toFixed(1), q.z.toFixed(1), q.hp, q.dead, q.bite, q.victim]),
    }
  })
async function open(hash = '') {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 0.75 })
  pages.push(page)
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => {
    console.error(e.message, e.stack?.slice(0, 300))
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 230))
      console.error('Chrome', m.text().slice(0, 280))
    }
  })
  const url = new URL(base)
  url.search = hash ? '?qa&liviano&zombis' : '?qa&liviano'
  url.hash = hash
  await page.goto(url.href, { waitUntil: 'commit', timeout: 95000 })
  await page.waitForFunction(() => !!window.demo?.pulso, null, { timeout: 200000 })
  await page.evaluate(() => {
    if (!demo.pulso.z) throw Error('No se cargó el modo zombis. Verificá la compilación web.')
    demo.state.quality = 0.74
    window.dispatchEvent(new Event('resize'))
  })
  await until(page, () => demo.state.time > 1 || demo.state.mode === 'brote')
  return page
}
export async function check(action) {
  let step = 'Abrir el juego en Chrome'
  const mark = (name) => {
    step = name
  }
  try {
    await action({ open, until, shot, state, mark, errors, pages, tag })
  } catch (error) {
    console.error('Falló', step)
    for (const [i, page] of pages.entries()) {
      console.error(await state(page).catch(() => null))
      await shot(page, 'error-' + i).catch(() => null)
    }
    throw error
  } finally {
    await browser.close()
    site?.close()
  }
}
