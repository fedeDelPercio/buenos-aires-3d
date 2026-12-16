import { T, renderer } from './engine.js'
import { iconoArcade } from './iconosArcade.js'
import { equipos } from './pulsoSim.js'

// Reuse the in-game objects, materials and environment. One small offscreen
// pass per model the first time the user opens the selector.
function pictures(view, buttons) {
  const studio = new T.Scene()
  const target = new T.WebGLRenderTarget(576, 208, { samples: 2 })
  target.texture.colorSpace = T.SRGBColorSpace
  const ortho = new T.OrthographicCamera(-0.5, 0.5, 0.2, -0.2, 0.01, 5)
  const fill = new T.HemisphereLight(0xeef5ff, 0xc5bec2, 2.15)
  const key = new T.DirectionalLight(0xffedd0, 3.43)
  const rim = new T.DirectionalLight(0xc3e4ff, 3)
  key.position.set(-3, 4, -0.6)
  rim.position.set(2, 1, 1.3)
  studio.environment = view.environment
  studio.environmentIntensity = 1.15
  studio.add(fill, key, rim)
  const color = renderer.getClearColor(new T.Color()),
    opacity = renderer.getClearAlpha()
  const previous = renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  renderer.setClearColor(0, 0)
  const { width, height } = target,
    ratio = width / height
  const bytes = new Uint8Array(width * height * 4)
  try {
    for (let i = 0; i < buttons.length; i++) {
      const { root, core, drops } = view.modelo(i)
      const copy = root.clone()
      copy.position.set(0, 0, 0)
      copy.rotation.set(0, 0, 0)
      copy.visible = true
      copy.getObjectByName('destello')?.removeFromParent()
      copy.traverse((o) => {
        if (['destello', 'gotas', 'punto'].includes(o.name)) o.visible = false
      })
      const twin = copy.children[root.children.indexOf(core)]
      if (twin) {
        twin.position.set(-54, 0, -40)
        twin.rotation.set(0, 0, 0)
      }
      const wet = copy.children[root.children.indexOf(drops)]
      if (wet) wet.visible = false
      studio.add(copy)
      const bounds = new T.Box3().setFromObject(copy, true)
      const size = bounds.getSize(new T.Vector3())
      const origin = bounds.getCenter(new T.Vector3())
      ortho.position.set(-1.8, 0.38, -0.69).add(origin)
      ortho.lookAt(origin)
      const widthScene = Math.max(size.z * 1.14, size.y * ratio * 1.23)
      ortho.left = -(ortho.right = widthScene * 0.5)
      ortho.bottom = -(ortho.top = (widthScene * 0.5) / ratio)
      ortho.updateProjectionMatrix()
      renderer.render(studio, ortho)
      renderer.readRenderTargetPixels(target, 0, 0, width, height, bytes)
      const canvas = buttons[i].querySelector('canvas')
      canvas.width = width
      canvas.height = height
      const c = canvas.getContext('2d'),
        data = c.createImageData(width, height)
      for (let y = 0; y < height; y++) {
        const start = (height - 1 - y) * width * 4
        data.data.set(bytes.subarray(start, start + width * 4), y * width * 4)
      }
      c.putImageData(data, 0, 0)
      studio.remove(copy)
    }
  } finally {
    renderer.setClearColor(color, opacity)
    renderer.setRenderTarget(previous)
    target.dispose()
  }
}
export function selector({ choose, menu, openPicker, store }) {
  const shell = document.querySelector('#menu section')
  shell.insertAdjacentHTML(
    'beforeend',
    `<div id="equipo" hidden>
  <p id="howGear"></p>
  <div class="gear-grid">${equipos
    .map(
      (g, i) => `
   <button type="button" data-gear="${i}" style="--tono:${g.css}">
     <div><kbd>${i + 1}</kbd><small>${g.type}</small></div>
     ${g.kind ? iconoArcade(g.kind) : '<canvas aria-hidden="true"></canvas>'}
     <div><b>${g.name}</b><span>${g.unlimited ? 'Sin límite' : g.max + ' cargas'}</span></div>
   </button>`,
    )
    .join('')}</div>
  <div class="gear-actions"><small>Rueda del mouse para cambiar</small><button type="button" id="p-store"><kbd>Q</kbd> Guardar</button></div>
 </div>`,
  )
  const buttons = [...shell.querySelectorAll('[data-gear]')]
  const cancel = document.getElementById('p-store')
  const main = document.getElementById('p-mode')
  main.insertAdjacentHTML(
    'afterend',
    '<button class="tool" id="p-open" title="Elegir equipo (Tab)" aria-label="Elegir equipo"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>',
  )
  document.getElementById('p-open').onclick = openPicker
  main.title = 'Equipar o guardar (Q) · Elegir con Tab'
  cancel.onclick = () => {
    menu()
    store()
  }
  buttons.forEach(
    (el, i) =>
      (el.onclick = () => {
        menu()
        choose(i)
      }),
  )
  let rendered = false
  return function open(rig, slot, ready, on, live) {
    if (!rendered) {
      pictures(rig, buttons.slice(0, 3))
      rendered = true
    }
    document.getElementById('howGear').textContent = !ready
      ? 'Elegí ahora. Vas a tenerlo en la mano cuando vuelvas a estar a pie en la calle.'
      : live
        ? 'El cambio se aplica al volver a la defensa.'
        : 'Elegí un equipo para usar en la ciudad. La defensa del Obelisco es opcional.'
    cancel.disabled = !on
    cancel.lastChild.textContent = live ? ' Salir de la defensa' : ' Guardar'
    buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === slot && on)))
  }
}
