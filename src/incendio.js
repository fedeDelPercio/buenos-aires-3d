import { T, scene, clamp, lightProfile } from './engine.js'
import { body } from './autos.js'
import { modelOf, halfWidth, lengthOf } from './dimensiones.js'
import { streetAudio } from './audio.js'

// Keep the fuse on the vehicle, not its occupant or its visibility. Leaving a
// car, turning the camera or walking out of range cannot replay the explosion.
const damage = new Map()
const soot = new Map()
const sounds = new Set()
let clock = 0,
  sprites,
  flashBuffer,
  crackleBuffer,
  crackle
const fuse = 1.8
const tau = 2 * Math.PI

function soundAt(o, p, distance, gain, pan) {
  const dx = o.x - p.x,
    dz = o.z - p.z,
    yaw = p.a + (p.look || 0)
  const level = 1 / (1 + distance * 0.073)
  const shift = (-Math.cos(yaw) * dx + Math.sin(yaw) * dz) / Math.max(2, distance)
  gain.gain.value = level * (p.ride || p.indoors ? 0.24 : 1)
  pan.pan.value = clamp(shift, -0.9, 0.9)
}

// Two reusable mono buffers. The sharp transient, bass sweep, debris and
// reflections share the normal master gain and pause/mute controls.
function noise(ctx, loop) {
  const rate = ctx.sampleRate,
    buffer = ctx.createBuffer(1, Math.floor(rate * 2.4), rate)
  const data = buffer.getChannelData(0)
  let low = 0,
    mid = 0,
    click = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      white = Math.random() * 2 - 1
    low += 0.019 * (white - low)
    mid += 0.16 * (white - mid)
    if (Math.random() < 0.00091) click = Math.random() * 0.28
    click *= 0.993
    if (loop) {
      data[i] = low * (0.45 + 0.09 * Math.sin(t * 18)) + click * white
    } else {
      const blast = mid * 0.83 * Math.exp(-t * 5) + white * 0.36 * Math.exp(-t * 33)
      const bass = Math.sin(t * 205 + 23 * (1 - Math.exp(-t * 20))) * 0.39 * Math.exp(-t * 4)
      const tail = (low * 1.36 + click * white * 0.55) * Math.exp(-t * 1.95)
      const echo = i > rate * 0.156 ? data[i - Math.round(rate * 0.156)] * 0.175 : 0
      data[i] = clamp((blast + bass + tail) * Math.min(1, t * 900) + echo, -0.95, 0.95)
    }
  }
  return buffer
}
function sourceAt(o, p, d, loop) {
  const { enabled, ctx, out } = streetAudio()
  if (!enabled || !ctx) return
  const src = ctx.createBufferSource(),
    volume = ctx.createGain(),
    pan = ctx.createStereoPanner()
  src.buffer = loop ? (crackleBuffer ??= noise(ctx, true)) : (flashBuffer ??= noise(ctx, false))
  src.loop = loop
  soundAt(o, p, d, volume, pan)
  volume.gain.value *= loop ? 0.41 : 0.86
  src.connect(volume).connect(pan).connect(out)
  const item = { src, volume, pan }
  sounds.add(item)
  src.onended = () => {
    sounds.delete(item)
    src.disconnect()
    volume.disconnect()
    pan.disconnect()
  }
  src.start(ctx.currentTime + (loop ? 0 : d / 343))
  return item
}

// Tileable turbulent density. Prebake once so large clouds in front of the
// camera require a single filtered texture read, including on integrated GPUs.
function field() {
  const n = 128,
    data = new Uint8Array(n * n)
  for (let size = 4; size <= 64; size *= 2) {
    const cells = new Float32Array(size * size)
    for (let i = 0; i < cells.length; i++) cells[i] = Math.random()
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * size) / n,
          v = (y * size) / n,
          a = Math.floor(u),
          b = Math.floor(v)
        const dx = (u - a) ** 2 * (3 - 2 * (u - a)),
          dy = (v - b) ** 2 * (3 - 2 * (v - b))
        const A = (a + 1) % size,
          B = (b + 1) % size
        const lo = cells[b * size + a] * (1 - dx) + cells[b * size + A] * dx
        const hi = cells[B * size + a] * (1 - dx) + cells[B * size + A] * dx
        data[y * n + x] += ((lo * (1 - dy) + hi * dy) * 512) / size
      }
  }
  const map = new T.DataTexture(data, n, n, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// All billboards, asphalt glow and scorch marks share a single instanced draw.
function particles() {
  const limit = lightProfile ? 600 : 1296
  const geo = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry()
  geo.setIndex(plane.index)
  geo.setAttribute('position', plane.attributes.position)
  const attribute = (key) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4)
    a.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(key, a)
    return a
  }
  const center = attribute('origin'),
    shape = attribute('shape')
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    premultipliedAlpha: true,
    uniforms: { clouds: { value: field() }, elapsed: { value: 0 } },
    vertexShader: `
      attribute vec4 origin,shape;
      varying vec2 point;
      varying float kind,intensity,seed;
      void main(){
        point=position.xy*2.;
        kind=origin.w;
        intensity=shape.z;
        seed=shape.w;
        vec2 scale=position.xy*shape.xy;
        vec4 eye=modelViewMatrix*vec4(origin.xyz,1.);
        if(kind==0.||kind==3.){
          vec2 xz=mat2(cos(seed),-sin(seed),sin(seed),cos(seed))*scale;
          eye+=modelViewMatrix*vec4(xz.x,0.,xz.y,0.);
        }else{
          eye.xy+=scale;
          intensity*=smoothstep(.18,.74,-eye.z);
        }
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      uniform sampler2D clouds;
      uniform float elapsed;
      varying vec2 point;
      varying float kind,intensity,seed;
      void main(){
        vec2 p=point;
        float r=dot(p,p);
        if(r>1.)discard;
        float f=1.-r;
        float a=0.;
        vec3 rgb=vec3(0.);
        if(kind==4.){
          rgb=vec3(1.,.47,.11)*f*f*intensity;
        }else if(kind==3.){
          rgb=vec3(1.,.23,.037)*f*f*f*intensity;
        }else{
          float motion=kind==2.?1.43:kind==0.?0.:.115;
          float density=texture2D(clouds,p*.46+vec2(seed,seed*.23-elapsed*motion)).r;
          if(kind==0.){
            a=intensity*smoothstep(0.,.65,f+(density-.55)*.65);
            rgb=vec3(.057,.047,.045)*a;
          }else if(kind==1.){
            float t=f+(density-.52)*.91;
            a=intensity*smoothstep(0.,.86,t)*smoothstep(0.,.22,f);
            rgb=vec3(.14,.136,.136)*(.58+density+p.y*.34)*a;
          }else{
            float body=kind==2.?1.-length(vec2(p.x*(1.38+.55*p.y),p.y))-.135*p.y:f;
            float heat=smoothstep(.11,.92,body+(density-.54)*1.37)*smoothstep(0.,.21,f);
            vec3 flame=mix(vec3(.98,.12,.004),vec3(1.,.94,.50),heat*heat);
            a=clamp(intensity*heat,0.,1.);
            rgb=flame*a;
            a*=.73;
          }
        }
        gl_FragColor=vec4(rgb,a);
      }`,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 11
  mesh.layers.set(1)
  scene.add(mesh)
  let count = 0
  return {
    map: mat.uniforms.clouds.value,
    put(x, y, z, type, w, h, opacity, seed) {
      if (count === limit || opacity < 0.002) return
      center.setXYZW(count, x, y, z, type)
      shape.setXYZW(count, w, h, opacity, seed)
      count++
    },
    commit() {
      geo.instanceCount = count
      mesh.visible = count > 0
      if (count) {
        center.needsUpdate = shape.needsUpdate = true
        mat.uniforms.elapsed.value = clock
      }
      count = 0
    },
  }
}

// The soot film follows the same doors, windscreen and panels as the vehicle.
// Geometry is shared by cars with the same body, irrespective of paintwork.
const pose = new T.Object3D()
function residue(o) {
  const type = o.bus ? 'bus' : modelOf(o.id)
  let layer = soot.get(type)
  if (!layer) {
    let geo
    if (o.bus) {
      geo = new T.BoxGeometry(2.513, 2.936, 11.7)
      geo.translate(0, 1.719, 0.091)
    } else {
      const { g, glass, door, panes, trim } = body(o.id, 0x292720)
      for (const b of [glass, ...door, ...panes, trim]) {
        const start = g.v.length / 3
        for (const i of b.i) g.i.push(start + i)
        for (const n of b.v) g.v.push(n)
      }
      geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(g.v, 3))
      geo.setIndex(g.i)
    }
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: { clouds: { value: sprites.map } },
      vertexShader: `
        varying vec3 v;
        void main(){
          v=position;
          gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(v,1.);
        }`,
      fragmentShader: `
        uniform sampler2D clouds;
        varying vec3 v;
        void main(){
          float flake=texture2D(clouds,v.xz*1.2+v.y*.78).r;
          float ash=texture2D(clouds,v.xz*.28+v.y*.33).r;
          float rust=smoothstep(.50,.81,ash*flake);
          float a=clamp(.60+ash*.40+v.z*.033,.46,.97);
          gl_FragColor=vec4(vec3(.053,.05,.049)+.082*flake+vec3(.26,.092,.03)*rust,a);
        }`,
    })
    mat.forceSinglePass = true
    layer = new T.InstancedMesh(geo, mat, 24)
    layer.count = 0
    layer.frustumCulled = false
    layer.layers.set(1)
    layer.renderOrder = 5
    scene.add(layer)
    soot.set(type, layer)
  }
  if (layer.count >= layer.instanceMatrix.count) return
  pose.position.set(o.x, 0.048 + (o.platform || 0), o.z)
  pose.rotation.y = o.a
  pose.scale.setScalar(1.003)
  pose.updateMatrix()
  layer.setMatrixAt(layer.count++, pose.matrix)
}

function draw(o, hp, age, d) {
  const { put } = sprites
  const bus = o.bus
  const s = Math.sin(o.a),
    c = Math.cos(o.a)
  const len = lengthOf(o),
    w = halfWidth(o),
    height = o.platform || 0
  const hood = bus ? -len * 0.83 : len * 0.73
  const x = o.x + hood * s,
    z = o.z + hood * c,
    y = height + (bus ? 1.53 : 0.98)
  const phase = clock + ((o.netId || 0) % 77) * 0.39
  const k = 1 - hp / 50
  const blew = age >= 0
  const burst = blew && age < 1.38
  const far = d > 58 || lightProfile
  if (blew) {
    put(o.x, height + 0.069, o.z, 0, 6 * w, 3.41 * len, 0.87, o.a)
    if (d < 125) residue(o)
    if (age > 34) return
  }

  const haze = blew ? clamp((34 - age) / 20) : 1
  const flame =
    hp > 18
      ? 0
      : hp > 0
        ? 0.4 + 0.44 * (1 - hp / 18)
        : blew
          ? 1.34 * clamp((14 - age) / 11)
          : 1 + 0.42 * (age + fuse)
  const smoke = far ? 7 : 14
  const rise = 2 + 3.5 * k + (blew ? 2 : 0)
  for (let i = 0; i < smoke; i++) {
    const t = (phase * 0.36 + i / smoke) % 1,
      seed = 2.4 * i
    const a = t * rise,
      r = (0.72 + t * 2.5) * (blew ? 1.4 : 1)
    const drift = t * (0.9 + Math.sin(phase * 0.84 + t) * 0.33)
    const dx = (0.16 + 0.48 * t) * Math.sin(seed + t * 4)
    const dz = (blew ? -hood * 0.57 : 0) - clamp(o.speed || 0, -12, 16) * t * 0.85
    put(
      x + c * dx + s * dz + drift,
      y + a,
      z - s * dx + c * dz,
      1,
      r,
      r * 1.24,
      haze * (0.23 + 0.62 * k) * (1 - t) ** 1.25,
      seed,
    )
  }
  if (!flame) return
  const flicker = 0.88 + 0.085 * Math.sin(phase * 26) + 0.069 * Math.cos(phase * 41)
  put(x, height + 0.077, z, 3, 5.3 * w, 5.3, 0.49 * flame * flicker, o.a)
  const tongues = far ? 4 : 8
  for (let i = 0; i < tongues; i++) {
    const t = (phase * 1.87 + i / tongues) % 1
    const dx = 0.78 * w * Math.cos(i * 2.47) + t * 0.17
    const dz = (blew ? -len * 0.48 : 0) + 0.28 * Math.sin(i * 1.4) - (o.speed || 0) * t * 0.048
    const h = flame * flicker * (1.11 + 0.41 * Math.cos(i + phase * 12)) * (bus ? 1.6 : 1)
    put(
      x + c * dx + s * dz,
      y + h * (0.28 + t * 0.58),
      z - s * dx + c * dz,
      2,
      0.48 + flame * 0.48,
      h * 1.38,
      1.15 - t * 0.88,
      i * 1.41,
    )
  }
  put(x, y + 0.36, z, 4, 3 * w, 2.6, 0.19 * flame * flicker, 0)
  if (!burst) return
  const t = age / 1.38,
    origin = o.x + s * hood * 0.46,
    end = o.z + c * hood * 0.46
  const flash = Math.exp(-age * 8.65)
  put(origin, y + 1, end, 4, 14, 11, 2.2 * flash, 0)
  put(origin, height + 0.078, end, 3, 19, 18, 2 * flash, 0)
  for (let i = 0; i < (far ? 5 : 10); i++) {
    const theta = i * 2.4,
      r = (1 - Math.exp(-age * 5)) * (1.52 + Math.sin(i) * 0.34)
    const size = (1.26 + 2.58 * r) * (1 - 0.43 * t)
    put(
      origin + Math.cos(theta) * r,
      y + t * (2 + 2.68 * (i % 3)),
      end + Math.sin(theta) * r,
      5,
      size,
      size,
      1.26 * (1 - t) ** 1.54,
      i * 0.71,
    )
  }
  for (let i = 0; i < (far ? 17 : 48); i++) {
    const angle = i * 2.399,
      range = age * (2.4 + 4.1 * Math.sin(i * 1.9) ** 2)
    const Y = y + age * (3 + 6 * Math.cos(i * 1.62) ** 2 - 8 * age)
    if (Y <= height + 0.08) continue
    put(
      origin + range * Math.cos(angle),
      Y,
      end + range * Math.sin(angle),
      4,
      0.073,
      0.157,
      1.75 * (1 - t),
      0,
    )
  }
}

export function incendio(vehicles, player, dt, health) {
  clock += dt
  for (const mesh of soot.values()) mesh.count = 0
  let nearest,
    closest = 24
  for (const o of vehicles) {
    const hp = health(o)
    const id = o.netId ?? o
    if (!(hp <= 45)) {
      if (damage.size) damage.delete(id)
      continue
    }
    const d = Math.hypot(o.x - player.x, o.z - player.z)
    let age = -fuse
    if (hp <= 0) {
      const previous = damage.get(id) || 0
      const next = previous + dt
      damage.set(id, next)
      age = next - fuse
      if (previous < fuse && next >= fuse && d < 180) sourceAt(o, player, d, false)
    } else damage.delete(id)
    if (d > 155) continue
    if (hp <= 18 && age < 12 && d < closest) {
      closest = d
      nearest = o
    }
    sprites ??= particles()
    draw(o, hp, age, d)
  }
  if (nearest && dt > 0) {
    if (!crackle) crackle = sourceAt(nearest, player, closest, true)
    else {
      soundAt(nearest, player, closest, crackle.volume, crackle.pan)
      crackle.volume.gain.value *= 0.41
    }
  } else if (crackle) {
    crackle.src.stop()
    crackle = null
  }
  sprites?.commit()
  for (const mesh of soot.values()) {
    mesh.visible = mesh.count > 0
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
  }
}
export function limpiarIncendios() {
  damage.clear()
  clock = 0
  sprites?.commit()
  for (const mesh of soot.values()) mesh.visible = false
  for (const item of sounds) item.src.stop()
  sounds.clear()
  crackle = null
}
