import { scene, T, PI, TAU, clamp, camera, canvasTex } from './engine.js'
import { horn, streetAudio } from './audio.js'
import { stopVoice } from './ciudadViva.js'
import { hinchada } from './hinchada.js'
import { adUpdate } from './city.js'
const { sin, cos, abs } = Math
// El momento decisivo se dibuja en la misma textura que los carteles de Corrientes.
function cancha(c, t, index) {
  const text = (s, x, y, size, color = '#fff') => {
    c.fillStyle = color
    c.font = '900 ' + size + 'px Arial'
    c.textAlign = 'center'
    c.fillText(s, x, y, 730)
  }
  if (t < 0) {
    for (let j = 0; j < 10; j++) {
      c.fillStyle = j % 2 ? '#2e9950' : '#378a49'
      c.fillRect(j * 78, 0, 78, 384)
    }
    c.strokeStyle = '#ffffff9c'
    c.lineWidth = 4
    c.strokeRect(73, 28, 622, 228)
    c.strokeStyle = 'white'
    c.lineWidth = 8
    c.strokeRect(228, 42, 312, 125)
    c.lineWidth = 1
    for (let i = 0; i < 29; i++) c.strokeRect(228, 42, 11 * i, 125)
    for (let i = 0; i < 12; i++) c.strokeRect(228, 42, 312, 10 * i)
    const shot = clamp((t + 0.7) / 0.7)
    const man = (x, y, color) => {
      c.lineWidth = 9
      c.strokeStyle = '#151b24'
      c.beginPath()
      c.moveTo(x - 13, y)
      c.lineTo(x, y - 24)
      c.lineTo(x + 13, y)
      c.stroke()
      c.fillStyle = color
      c.fillRect(x - 16, y - 55, 32, 34)
      c.fillStyle = '#a36237'
      c.beginPath()
      c.arc(x, y - 62, 10, 0, TAU)
      c.fill()
      c.strokeStyle = color
      c.beginPath()
      c.moveTo(x - 26, y - 29)
      c.lineTo(x, y - 54)
      c.lineTo(x + 26, y - 29)
      c.stroke()
    }
    man(384 - shot * 88, 169, '#fb9c2e')
    man(316 + 56 * clamp((t + 2) / 1.3), 391 - 91 * clamp((t + 2) / 1.3), '#bbebff')
    c.fillStyle = 'white'
    c.strokeStyle = '#111'
    c.lineWidth = 3
    c.beginPath()
    c.arc(388 + 125 * shot, 296 - shot * 193, 12, 0, TAU)
    c.fill()
    c.stroke()
    c.fillStyle = '#06162f'
    c.fillRect(16, 12, 198, 53)
    text('ARG  3  :  3  FRA', 115, 47, 23)
    text('PENALES', 621, 359, 34)
  } else {
    c.fillStyle = index % 2 ? '#093464' : '#57b3e8'
    c.fillRect(0, 0, 768, 384)
    c.fillStyle = '#fff3'
    for (let j = 0; j < 32; j++) {
      const a = (TAU * j) / 32 + t * 0.14
      c.beginPath()
      c.moveTo(384, 190)
      c.lineTo(384 + 550 * cos(a), 190 + 550 * sin(a))
      c.lineTo(384 + 550 * cos(a + 0.08), 190 + 550 * sin(a + 0.08))
      c.fill()
    }
    text('★    ★    ★', 384, 85, 70, '#ffda46')
    text(t < 3 ? '¡GOOOOL!' : index % 2 ? 'ARGENTINA' : 'CAMPEONES', 384, 231, 124)
    text(index % 2 ? 'CAMPEÓN DEL MUNDO' : 'ARGENTINA   4 – 2   FRANCIA', 384, 321, 47)
  }
}
function papelitos() {
  const count = 7600,
    attrs = new Float32Array(count * 4),
    geo = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry(0.085, 0.125)
  geo.index = plane.index
  geo.setAttribute('position', plane.attributes.position)
  for (let i = 0; i < count; i++)
    attrs.set([Math.random(), Math.random(), Math.random(), Math.random()], 4 * i)
  geo.setAttribute('seed', new T.InstancedBufferAttribute(attrs, 4))
  geo.instanceCount = count
  const mat = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, at: { value: new T.Vector2() } },
    side: T.DoubleSide,
    vertexShader: `
 attribute vec4 seed;uniform float t;uniform vec2 at;varying vec3 tint;
 void main(){
 float r=seed.w*41.,a=r+t*(2.+seed.w*5.);
 float h=mod(seed.y*23.-t*(1.5+seed.w*1.2),23.);
 vec2 xz=mod(seed.xz*54.+t*vec2(.74,.22)-at,54.)+at-27.;
 xz+=vec2(sin(a),cos(r+t))*.39;
 vec3 pt=vec3(xz.x,h,xz.y);
 vec2 p=position.xy*min(1.,t*.76);
 pt+=vec3(cos(a)*p.x-sin(a)*p.y,(sin(a)*p.x+cos(a)*p.y)*cos(a*.64),sin(a*.64)*p.y);
 tint=(seed.w<.48?vec3(.26,.71,.99):(seed.w>.94?vec3(.99,.76,.24):vec3(1.)))*(.83+.17*sin(a));
 gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}`,
    fragmentShader: 'varying vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}',
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.layers.set(2)
  scene.add(mesh)
  return (t, p) => {
    mesh.visible = t > 0 && !p.indoors && !p.ride
    mat.uniforms.t.value = t
    mat.uniforms.at.value.set(p.x, p.z)
  }
}
function pirotecnia() {
  const amount = 10 * 212,
    geo = new T.BufferGeometry()
  const verts = new T.Float32BufferAttribute(new Float32Array(amount * 3), 3),
    colors = new T.Float32BufferAttribute(new Float32Array(amount * 3), 3)
  geo.setAttribute('position', verts)
  geo.setAttribute('color', colors)
  const tex = canvasTex(32, 32, (c) => {
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16)
    g.addColorStop(0, 'white')
    g.addColorStop(0.27, '#ffffffab')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 32, 32)
  })
  const mat = new T.PointsMaterial({
    map: tex,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    size: 1.75,
  })
  const stars = new T.Points(geo, mat)
  stars.layers.set(1)
  stars.frustumCulled = false
  scene.add(stars)
  return (t) => {
    stars.visible = t > 0
    if (!stars.visible) return
    for (let j = 0; j < 10; j++) {
      const time = t + 2.4 + j * 0.569,
        n = Math.floor(time / 4.3),
        s = time - n * 4.3,
        angle = j * 2.4 + n * 4.18
      const x = 46 * sin(angle),
        z = 48 * cos(angle),
        h = 40 + 33 * Math.abs(sin(n * 9 + j))
      for (let i = 0; i < 212; i++) {
        const f = i + j * 212,
          a = i * 2.397,
          b = (2 * i) / 212 - 1,
          r = Math.sqrt(1 - b * b)
        const dt = Math.max(0, s - 0.84),
          d = (1 - Math.exp(-dt * 1.4)) * (9 + 9 * abs(cos(i * 4.53)))
        const k = s < 0.84 ? (i < 10 ? 1 : 0) : clamp(1 - dt * 0.39) * (0.8 + 0.2 * sin(i + 25 * t))
        colors.setXYZ(
          f,
          k * (j % 3 === 0 ? 0.4 : 1),
          k * (j % 3 === 1 ? 0.71 : 1),
          k * (j % 3 === 1 ? 0.37 : 1),
        )
        verts.setXYZ(f, x + r * cos(a) * d, h * clamp(s / 0.84) + b * d - 2.3 * dt * dt, z + sin(a) * r * d)
      }
    }
    verts.needsUpdate = colors.needsUpdate = true
  }
}
function tribuna() {
  const { ctx, out } = streetAudio()
  if (!ctx) return null
  const mix = ctx.createGain(),
    src = ctx.createBufferSource()
  mix.gain.value = 0.001
  mix.connect(out)
  const buf = ctx.createBuffer(2, ctx.sampleRate * 7, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch)
    let x = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate
      x = 0.82 * x + 0.18 * (Math.random() * 2 - 1)
      const chorus = sin((t * TAU * 9) / 7)
      data[i] =
        (x + 0.049 * sin(1285 * t + 21 * sin(t * 8)) + 0.026 * sin(2191 * t + 36 * sin(4 * t))) *
        (0.74 + 0.22 * chorus) *
        clamp(Math.min(t, 7 - t) * 60)
    }
  }
  src.loop = true
  src.buffer = buf
  src.connect(mix)
  src.start()
  let beat = -1
  return {
    stop() {
      src.stop()
      mix.disconnect()
    },
    tick(t, p) {
      mix.gain.setTargetAtTime(
        p.indoors ? 0.04 : t < -0.87 ? 0.071 : t < 0 ? 0.001 : t < 5 ? 0.56 : 0.25,
        ctx.currentTime,
        0.11,
      )
      const k = Math.floor(t * 5)
      if (t < 0 || k === beat || p.indoors) return
      beat = k
      if (k % 11 === 1) horn(0.028)
      if (k % 8 === 3 || k % 8 === 5) return
      const o = ctx.createOscillator(),
        g = ctx.createGain()
      const at = ctx.currentTime
      o.frequency.value = k % 2 === 0 ? 115 : 224
      o.frequency.exponentialRampToValueAtTime(k % 2 ? 90 : 44, at + 0.14)
      g.gain.value = k % 2 ? 0.08 : 0.19
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.235)
      o.connect(g).connect(out)
      o.start()
      o.stop(at + 0.25)
    },
  }
}
export function campeonato({ state, p, toast }) {
  const hud = document.getElementById('hud')
  hud.insertAdjacentHTML('beforeend', '<div id="final" hidden><span></span><strong></strong></div>')
  const score = document.getElementById('final')
  let t = null,
    crowd,
    fire,
    paper,
    audio,
    salto = -1,
    next = 0
  const broadcast = (ctx, i) => cancha(ctx, t, i)
  function start(at = -10.6) {
    if (t !== null) end()
    crowd ??= hinchada()
    paper ??= papelitos()
    fire ??= pirotecnia()
    audio = tribuna()
    t = at
    if (at < -7) state.voice('radio', 'radio', 1.05)
    adUpdate(state.time, broadcast)
    next = 5
    tick(0)
  }
  function end() {
    t = null
    audio?.stop()
    audio = null
    stopVoice('radio')
    score.hidden = true
    state.bandera = false
    state.festejo = false
    state.cantando = 0
    crowd?.tick(null, p)
    fire?.(-1)
    paper?.(-1, p)
    adUpdate(state.time)
  }
  function jump() {
    if (!(t > 0) || p.drive || p.transit || p.ride || p.indoors || salto > 0) return
    salto = 0.59
  }
  function tick(dt) {
    if (t == null) return
    salto -= dt
    const old = t
    t += dt
    if (state.partyAt != null) t = Math.max(t, (performance.now() - state.partyAt) / 1000 - 10.6)
    if (t >= 0 && old < 0) {
      state.voice('gol', 'radio', 1.12)
      horn(0.06)
    }
    if (t > 0 && t > next) {
      next = t + 10 + Math.random() * 8
      state.voice('dale', 'radio', 0.46)
    }
    state.festejo = t >= 0
    state.cantando = Math.max(0, (state.cantando || 0) - dt)
    score.hidden = t > 9
    if (!score.hidden) {
      const s = t < 0 ? 'FINAL   ·   PENALES' : '★   ★   ★'
      const msg =
        t < -1
          ? 'ARG   3   –   3   FRA'
          : t < 0
            ? 'Último penal…'
            : t < 3
              ? '¡GOOOOOOL!'
              : '¡Argentina campeón!'
      if (msg !== score.lastChild.textContent) {
        score.firstChild.textContent = s
        score.lastChild.textContent = msg
      }
    }
    if (t > 9 && old <= 9) toast('Festejo en el Obelisco · F para la bandera · Espacio para saltar')
    audio?.tick(t, p)
    crowd.tick(t, p)
    fire(t)
    paper(t, p)
  }
  const available = () => t > 0 && !p.indoors && !p.ride && !p.transit && !p.drive && !p.change && !p.shared
  return {
    start,
    end,
    tick,
    broadcast,
    jump,
    toggle() {
      if (t === null) start()
      else {
        end()
        toast('Terminó el festejo')
      }
    },
    prompt() {
      return available() ? (state.bandera ? 'Guardar la bandera' : 'Agitar la bandera') : ''
    },
    use() {
      if (available()) {
        state.bandera = !state.bandera
        if (state.bandera) {
          jump()
          state.voice('dale', 'radio', 0.93)
          next = t + 9
        }
      }
    },
    lean() {
      if (salto > 0 && available()) camera.position.y += 0.39 * Math.sin((PI * salto) / 0.59)
    },
    get active() {
      return t != null
    },
    get status() {
      return { t, count: crowd?.count || 0, flag: !!state.bandera }
    },
  }
}
