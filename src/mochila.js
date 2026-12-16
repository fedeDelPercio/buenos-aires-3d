import { T, renderer } from './engine.js'
import { mochilaModelo } from './mochilaModelo.js'
import { equipos } from './pulsoSim.js'
import './mochila.css'

const $ = (id) => document.getElementById(id)
const foods = [
  [
    'pizza',
    'Porción de muzza',
    'Güerrín',
    '#ffb455',
    'M3 4Q14 1 21 9L6 22Z M3 7Q13 4 19 11 M9 11a1 1 0 1 0 .1 0M13 10l1 1M8 16h1',
  ],
  [
    'cafe',
    'Cortado',
    'Café al paso',
    '#e4b28c',
    'M3 9h14v4a7 7 0 0 1-14 0ZM17 10h2a3 3 0 0 1 0 6h-2M3 21h15M7 6q2-1 0-4m5 4q2-1 0-4',
  ],
  [
    'burger',
    'Hamburguesa',
    'McDonald’s',
    '#ffda60',
    'M3 10a9 7 0 0 1 18 0ZM3 16h18v2q0 3-4 3H7q-4 0-4-3ZM2 13h10l3 2 3-2h4M8 7h.3M12 5h.3M15 7h.3',
  ],
  ['chocolate', 'Alfajor', 'Kiosco', '#f19e74', 'M4 8h16v8H4ZM4 9 1 6v12l3-3M20 9l3-3v12l-3-3M8 9v6m8-6v6'],
  [
    'soda',
    'Gaseosa',
    'Kiosco',
    '#8ed7fc',
    'M6 3h12M7 3v2l-1 2v12l1 2h10l1-2V7l-1-2V3M7 7h10M6 15l12-5M6 19l12-5',
  ],
]
const icon = (path) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>'
const packIcon = icon(
  'M9 5V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 12a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM7 21v-6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6M8 16h8M11 9h2',
)
const storage = 'ba.mochila.pedidos.v1'

// Draw on demand into the existing WebGL context. The city keeps its own
// viewport, and the preview costs no frames when the panel is closed.
function studio(canvas) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-0.258, 0.258, 0.258, -0.258, 0.02, 4)
  const bag = mochilaModelo(true)
  const key = new T.DirectionalLight(0xffeed9, 3.1),
    rim = new T.DirectionalLight(0x93cbff, 3.4)
  key.position.set(-3, 5, 3)
  rim.position.set(3, 2, -2)
  scene.add(bag, key, rim, new T.HemisphereLight(0xf3f7ff, 0xd5b7a5, 1.8))
  camera.position.set(0, 0.06, 1.6)
  camera.lookAt(0, 0, 0)
  const size = canvas.width,
    ctx = canvas.getContext('2d')
  const rt = new T.WebGLRenderTarget(size, size, { samples: 2 })
  rt.texture.colorSpace = T.SRGBColorSpace
  const raw = new Uint8Array(size * size * 4),
    data = ctx.createImageData(size, size)
  let angle = -0.19,
    pitch = 0.065,
    frame = 0
  function draw() {
    frame = 0
    const previous = renderer.getRenderTarget(),
      color = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha()
    try {
      bag.rotation.set(pitch, angle, 0, 'YXZ')
      renderer.setRenderTarget(rt)
      renderer.setClearColor(0, 0)
      renderer.render(scene, camera)
      renderer.readRenderTargetPixels(rt, 0, 0, size, size, raw)
      for (let i = 0; i < size; i++)
        data.data.set(raw.subarray(size * i * 4, size * (i + 1) * 4), size * (size - 1 - i) * 4)
      ctx.putImageData(data, 0, 0)
    } finally {
      renderer.setRenderTarget(previous)
      renderer.setClearColor(color, alpha)
    }
  }
  const paint = () => {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  let start
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    start = { x: e.clientX, y: e.clientY, angle, pitch }
  }
  canvas.onpointermove = (e) => {
    if (!start || !canvas.hasPointerCapture(e.pointerId)) return
    angle = start.angle + (e.clientX - start.x) * 0.014
    pitch = Math.max(-0.48, Math.min(0.54, start.pitch + (e.clientY - start.y) * 0.012))
    paint()
  }
  canvas.onlostpointercapture = () => (start = null)
  canvas.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    angle += e.key === 'ArrowLeft' ? -0.28 : 0.28
    paint()
  }
  draw()
  return bag
}
export function inventario({ menu, hands, pulso, p, state, toast }) {
  const amounts = {}
  let model,
    saved = {}
  try {
    saved = JSON.parse(localStorage.getItem(storage)) || {}
  } catch {}
  for (const [k] of foods) amounts[k] = Number.isSafeInteger(saved[k]) && saved[k] > 0 ? saved[k] : 0
  $('hud').insertAdjacentHTML(
    'beforeend',
    '<button id="openBag" class="tool" aria-label="Abrir mochila (I)" title="Mochila (I)">' +
      packIcon +
      '<kbd>I</kbd><b hidden></b></button>',
  )
  $('controls')
    .querySelector('dl')
    .insertAdjacentHTML('afterbegin', '<div><dt>Mochila e inventario</dt><dd><kbd>I</kbd></dd></div>')
  document.querySelector('#menu section').insertAdjacentHTML(
    'beforeend',
    `
    <div id="mochila" hidden>
      <div id="bagStudio">
        <div id="bagStage">
          <canvas id="bag3d" width="640" height="640" tabindex="0" aria-label="Mochila negra con pines de Los Piojos, Duff, Pink Floyd y Linkin Park. Arrastrá o usá las flechas para girarla"></canvas>
          <span>${icon('M4 9C-2 14 6 18 17 16M15 13l3 3-3 3M20 15c5-5-2-8-12-7M10 5 7 8l3 3')} Arrastrá para girar</span>
        </div>
        <div class="bag-caption"><strong>Los Piojos</strong><span>Buenos Aires</span></div>
      </div>
      <div id="bagContent">
        <div class="bag-title">Comida y bebida <span id="bagTotal"></span></div>
        <div id="bagHand" hidden><span></span><button type="button" id="bagSave"><kbd>E</kbd> Guardar</button></div>
        <div id="bagFoods">${foods
          .map(
            ([id, name, from, color, path]) => `
          <button data-item="${id}" style="--food:${color}">
            ${icon(path)}<span>${name}<small>${from}</small></span><b></b><em>Sacar</em>
          </button>`,
          )
          .join('')}
        </div>
        <div class="bag-title">Equipo <button id="bagMap" type="button">Ver armerías ↗</button></div>
        <div id="bagGear">${equipos.map((e, i) => `<button data-slot="${i}" style="--equip:${e.css}"><kbd>${i + 1}</kbd><span>${e.name}<small></small></span></button>`).join('')}</div>
        <p id="bagNote" role="status"></p>
      </div>
    </div>`,
  )
  function badge() {
    const total = Object.values(amounts).reduce((a, b) => a + b, 0)
    const el = $('openBag').querySelector('b')
    el.hidden = !total
    el.textContent = total > 99 ? '99+' : total
    $('bagTotal').textContent = total === 1 ? '1 guardado' : total + ' guardados'
  }
  let persistent = true
  function save() {
    try {
      localStorage.setItem(storage, JSON.stringify(amounts))
    } catch {
      persistent = false
    }
    badge()
  }
  function blocked() {
    if (pulso.z.active && pulso.z.stopped) return 'Esperá a volver a la partida.'
    if (hands.busy || p.change || pulso.z.status.rescue) return 'Terminá la acción para usar la mochila.'
    if (p.drive || p.shared || p.ride || p.transit) return 'Bajate para usar la mochila.'
    return ''
  }
  function update() {
    const holding = hands.status.held
    const reason = blocked()
    const restricted = reason || (pulso.defending ? 'Terminá la defensa para comer.' : '')
    const heldName = foods.find(([key]) => key === holding)?.[1]
    $('bagHand').hidden = !heldName
    $('bagHand').querySelector('span').textContent = heldName ? 'En mano · ' + heldName : ''
    $('bagSave').disabled = !!reason || !hands.ready()
    for (const b of $('bagFoods').children) {
      const count = amounts[b.dataset.item]
      b.querySelector('b').textContent = '× ' + count
      b.querySelector('em').hidden = !count
      b.disabled = !count || !!holding || !!restricted
      b.classList.toggle('empty', !count)
    }
    for (const b of $('bagGear').children) {
      const i = +b.dataset.slot
      const { sim } = pulso
      b.disabled = !!reason || !!holding
      b.querySelector('small').textContent = equipos[i].unlimited
        ? 'Sin límite'
        : sim.ammo[i] + sim.reserve[i] + ' / ' + (equipos[i].kind ? equipos[i].max : equipos[i].max * 5)
      b.setAttribute('aria-pressed', String(pulso.active && sim.pending === i && !holding))
    }
    $('bagMap').disabled = !!reason || pulso.defending
    $('bagNote').textContent =
      reason ||
      (!persistent
        ? 'Los pedidos quedan guardados sólo en esta sesión.'
        : holding
          ? 'Guardá el pedido para dejar las manos libres.'
          : restricted ||
            (pulso.z.active
              ? 'Cada comida o bebida recupera una vida.'
              : 'Abrí la mochila con un pedido en la mano para guardarlo.'))
  }
  function store() {
    if (blocked()) return
    const name = hands.stow()
    if (!name) return
    amounts[name]++
    save()
    update()
    if (persistent)
      $('bagNote').textContent =
        'Guardaste ' +
        foods.find(([key]) => key === name)[1].toLowerCase() +
        '. Elegí un pedido para sacarlo.'
  }
  function withdraw(id) {
    if (blocked() || pulso.defending || !amounts[id] || !hands.unpack(id)) return
    if (pulso.active && !pulso.z.active) pulso.exit()
    amounts[id]--
    save()
    menu()
  }
  function select(i) {
    if (blocked() || hands.carrying) return
    menu()
    pulso.choose(i)
  }
  function open() {
    if (hands.busy || p.change || pulso.z.status.rescue) {
      const msg = 'Terminá la acción para abrir la mochila'
      if (pulso.z.active) pulso.z.hint(msg)
      else toast(msg)
      return
    }
    menu('mochila')
  }
  $('openBag').onclick = open
  $('bagSave').onclick = store
  for (const b of $('bagFoods').children) b.onclick = () => withdraw(b.dataset.item)
  for (const b of $('bagGear').children) b.onclick = () => select(+b.dataset.slot)
  $('bagMap').onclick = () => {
    menu('mapPanel')
    document.querySelector('[data-cat="armerias"]').click()
  }
  badge()
  return {
    open,
    store,
    select,
    show() {
      update()
      model ??= studio($('bag3d'))
    },
  }
}
