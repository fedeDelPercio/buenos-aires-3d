import { T, scene, camera, material, Batch, textures, u, clamp, PI, TAU } from './engine.js'
import { humanModel } from './personas.js'
import { vehicles } from './mobility.js'
const { sin, cos, abs, hypot } = Math
export function tela(width, height, segments = 16) {
  const geo = new T.PlaneGeometry(width, height, segments, 6)
  geo.translate(width / 2, height / 2, 0)
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time: u.time, day: u.day, flag: { value: textures.flag } },
    vertexShader: `varying vec2 v;varying float lum;uniform float time;
 void main(){
 v=uv;vec3 p=position;
 float phase=time*5.;
 #ifdef USE_INSTANCING
 phase+=instanceMatrix[3].x;
 #endif
 float f=9.*v.x+v.y*1.5-phase;
 p.z+=v.x*(.13*sin(f)+.066*sin(f*1.68+v.y));
 p.y-=v.x*(.19+.08*cos(phase+4.*v.x));
 lum=.9+.12*cos(f)+.08*cos(f*1.68+v.y);
 vec4 q=vec4(p,1.);
 #ifdef USE_INSTANCING
 q=instanceMatrix*q;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*q;
 }`,
    fragmentShader: `uniform sampler2D flag;uniform float day;varying vec2 v;varying float lum;
 void main(){gl_FragColor=vec4(texture2D(flag,v).rgb*(.78+.24*day)*lum,1.);}`,
  })
  return { geo, m }
}
function farModel(id) {
  const b = new Batch(),
    skin = [0xc68c68, 0x936649, 0xe2a785][id % 3],
    navy = 0x222638
  for (const side of [1, -1]) {
    const x = 0.098 * side
    b.cyl(x, 0.074, 0, 0.077, 0.774, navy, 5, side === 1 ? 20 : 21, 0.094)
    b.box(x, 0.058, 0.039, 0.135, 0.091, 0.213, 0xc5c5c0, 0, side === 1 ? 20 : 21)
    b.cyl(side * 0.236, 0.773, 0.074, 0.05, 0.565, skin, 5, side === 1 ? 22 : 23, 0.065)
  }
  b.cyl(0, 0.83, 0, 0.175, 0.555, 0x88c3ea, 7, 18, 0.21)
  b.cyl(0, 1.381, 0, 0.082, 0.117, skin, 6, 18)
  b.cyl(0, 1.464, 0, 0.082, 0.192, skin, 7, 18, 0.102)
  b.cyl(0, 1.609, -0.017, 0.114, 0.092, id % 2 ? 0x2c201d : 0x513322, 6, 18, 0.08)
  return b
}
export function hinchada() {
  const root = new T.Group()
  scene.add(root)
  root.visible = false
  const base = material('person')
  const jersey = new T.ShaderMaterial({
    defines: base.defines,
    uniforms: base.uniforms,
    side: T.DoubleSide,
    vertexShader: base.vertexShader,
    fragmentShader: base.fragmentShader.replace(
      'float Y=garment.y;',
      `
 if((fx==18.&&garment.y>.832&&garment.y<1.40)||((fx==22.||fx==23.)&&garment.y>1.152)){
   vec2 st=garment.xy;
   float band=smoothstep(-.08,.08,cos(st.x*49.+.4*sin(st.y*33.)));
   vec3 tejido=mix(vec3(.25,.67,.93),vec3(.99,.98,.93),band);
   if(st.y>1.362||st.y<.864)tejido=vec3(.1,.135,.2);
   if(abs(st.x-.092)<.022&&abs(st.y-1.286)<.03&&garment.z>.066)tejido=vec3(1.,.75,.29);
   if(garment.z<-.075&&abs(st.y-1.166)<.106){
    vec2 o=(st-vec2(.04,1.166))/vec2(.043,.097);
    if(abs(st.x+.042)<.016||abs(length(o)-.74)<.22)tejido=vec3(.058,.071,.106);
   }
   col=tejido*(.62+.24*day+.17*n.y+.1*abs(n.x));
 }
 float Y=garment.y;`,
    ),
  })
  const pool = []
  function instances(g, m, n, person = false) {
    const mesh = new T.InstancedMesh(g, m, n)
    if (person)
      for (const key of ['leftGrip', 'rightGrip', 'gait']) {
        const size = key === 'gait' ? 4 : 3
        g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(size * n), size))
      }
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.layers.set(1)
    root.add(mesh)
    pool.push(mesh)
    return mesh
  }
  const skins = [3, 6, 7, 9, 10, 12, 13, 14]
  const bodies = skins.map((id, j) =>
    instances(humanModel(id, false).geo(), j === 1 ? base : jersey, 65, true),
  )
  const close = skins.map((id, j) => instances(humanModel(id).geo(), j === 1 ? base : jersey, 16, true))
  const far = skins.slice(0, 3).map((id) => instances(farModel(id).geo(), jersey, 1080, true))
  const rig = new T.Object3D()
  const flag = tela(1.39, 0.88, 10),
    flags = instances(flag.geo, flag.m, 520)
  const pole = new T.CylinderGeometry(0.014, 0.017, 1.84, 5)
  pole.translate(0, 0.457, 0)
  const poles = instances(pole, new T.MeshBasicMaterial({ color: 0xa77443 }), 520)
  const shade = new T.CircleGeometry(1, 8)
  shade.rotateX(-PI / 2)
  const shadows = instances(
    shade,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.32, color: 0x181320, depthWrite: false }),
    1000,
  )
  const glyphs = [],
    seed = 291222
  let current = seed
  function rnd() {
    current = (Math.imul(current, 1664525) + 1013904223) >>> 0
    return current / 4294967296
  }
  function person(x, z, delay, y = 0, balcony = false, from = null) {
    if (
      !balcony &&
      ((abs(z + 49) < 1.4 && abs(x - 3) < 5.5) ||
        (abs(z) < 4.9 && abs(x) < 5) ||
        abs(x) < 0.66 ||
        hypot(x - 2.36, z - 50.03) < 1.5)
    )
      return
    const t = rnd() * TAU,
      s = 0.898 + 0.17 * rnd()
    glyphs.push({
      x,
      z,
      delay,
      y,
      balcony,
      t,
      s,
      id: Math.floor(rnd() * 8),
      a: Math.atan2(-x, -z) + rnd() * 2.6 - 1.3,
      flag: rnd() < 0.155 || (balcony && rnd() < 0.44),
      amp: rnd(),
      from,
    })
  }
  // Fill the central islands first. Late arrivals walk down the avenue.
  for (let i = -69; i <= 70; i++) {
    const z = i * 1.29
    const wide = abs(z) < 22 ? 12 : abs(z) < 65 ? 9 : 6
    for (let j = -wide; j <= wide; j++) {
      if (rnd() < 0.155) continue
      let x = j * 1.34 - z * 0.026 + rnd() * 0.59
      if ((abs(z) < 9 && abs(x) > 6) || (abs(z + 81) < 3 && abs(x - 9) < 4)) continue
      person(x, z + rnd() * 0.63, abs(z) < 68 && rnd() < 0.035 ? -9 : 1.85 + rnd() * 29)
    }
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 290; i++) {
      const x = side * (44.7 + rnd() * 6),
        z = rnd() * 175 - 89
      if (abs(z) > 12) person(x, z, rnd() * 18)
    }
    // Fans in windows and on balconies along Cerrito and Carlos Pellegrini.
    for (let z = -138; z < 149; z += 4.4)
      if (abs(z) > 17 && abs(abs(z) - 126) > 10) {
        if (rnd() > 0.29) continue
        const x = side < 0 ? -66.3 : 73.66
        person(x, z, -8, 5.6 + 3.05 * Math.floor(rnd() * 4), true)
      }
  }
  const normal = new T.Vector3(),
    position = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const normalFans = glyphs.length,
    unloading = new Map()
  function clearBuses() {
    for (const [bus, record] of unloading) {
      if (!bus.driven && !bus.remote && bus.people === record.current) bus.people = record.orig
    }
    unloading.clear()
    glyphs.length = normalFans
  }
  function arrivals(t, p) {
    if (t <= 0 || t >= 17) return
    for (const bus of vehicles) {
      if (unloading.size >= 6) break
      if (
        !bus.bus ||
        bus.remote ||
        bus.driven ||
        bus.parked ||
        bus === p.transit?.o ||
        abs(bus.x) > 30 ||
        abs(bus.z) > 150 ||
        abs(bus.z) < 28 ||
        bus.speed > 0.12 ||
        !bus.people?.length ||
        unloading.has(bus)
      )
        continue
      const side = bus.x > 0 ? 1 : -1
      const count = Math.min(7, bus.people.length)
      const doorX = bus.x - 1.62 * cos(bus.a) + 4.18 * sin(bus.a),
        doorZ = bus.z + 1.62 * sin(bus.a) + 4.18 * cos(bus.a)
      bus.hold = Math.max(bus.hold || 0, 2.15 + 0.49 * count)
      unloading.set(bus, { orig: bus.people, current: bus.people, start: t, count })
      for (let j = 0; j < count; j++)
        person(
          side * (2 + 8 * rnd()),
          bus.z - Math.sign(bus.z) * (5 + 8 * rnd()),
          t + 0.7 + j * 0.47,
          0,
          false,
          { doorX, doorZ },
        )
    }
    for (const [bus, r] of unloading) {
      if (bus.remote || bus.driven || r.current !== bus.people) continue
      const n = Math.max(0, Math.min(r.count, Math.ceil((t - r.start - 0.69) / 0.47)))
      if (r.orig.length - n !== r.current.length) bus.people = r.current = r.orig.slice(n)
    }
  }
  function put(mesh, x, y, z, a, s = 1, roll = 0, sz = s) {
    if (mesh.count >= mesh.instanceMatrix.count) return
    rig.position.set(x, y, z)
    rig.rotation.set(0, a, roll, 'YXZ')
    rig.scale.set(s, s, sz)
    rig.updateMatrix()
    mesh.setMatrixAt(mesh.count++, rig.matrix)
  }
  function tick(t, p) {
    if (t == null) {
      root.visible = false
      clearBuses()
      for (const m of pool) m.count = 0
      return
    }
    root.visible = Math.abs(p.x) < 275 && Math.abs(p.z) < 305
    if (!root.visible) return
    for (const m of pool) m.count = 0
    arrivals(t, p)
    const dir = camera.getWorldDirection(normal)
    const overhead = p.y > 8
    const driver = p.drive || p.transit
    const safe = driver ? (p.bus || p.transit ? 8.4 : 3.9) : 1.15
    for (const fan of glyphs) {
      let { x, z, t: seed, id, s, amp, balcony, from } = fan
      const age = t - fan.delay
      if (age < 0) continue
      const k = clamp(age / (from ? Math.max(2, hypot(from.doorX - x, from.doorZ - z) / 2.65) : 5.4)),
        wave = t * 5.24 + seed
      let facing = fan.a + 0.27 * sin(0.85 * t + seed)
      if (k < 1 && !balcony) {
        const dx = from ? from.doorX - x : sin(fan.a) * (-3.8 - amp * 3)
        const dz = from ? from.doorZ - z : cos(fan.a) * (-3.8 - amp * 3)
        x += dx * (1 - k)
        z += dz * (1 - k)
        facing = Math.atan2(-dx, -dz)
      }
      const dx = x - p.x,
        dz = z - p.z,
        d = hypot(dx, dz)
      if (d > 215 || (!overhead && d > 4 && dx * dir.x + dz * dir.z < -0.05 * d)) continue
      if (!balcony && d < safe) {
        const f = (safe - d) / Math.max(0.08, d)
        x += dx * f
        z += dz * f
      }
      if (!balcony && d < 6 && abs(p.y - fan.y) < 3 && d < 0.18) continue
      const cheers = t >= 0 && age > 0.35
      const jump = cheers
        ? Math.pow(Math.max(0, sin(t * (6.6 + amp * 2.9) + seed)), 2) * (0.05 + amp * 0.25)
        : 0
      const y = fan.y + 0.057 + jump
      const arm = cheers ? 1.75 + 0.18 * sin(wave) + amp * 0.045 : 1.18
      const m = d < 8 ? close[id] : d < 24 ? bodies[id] : far[id % 3]
      const attrs = m.geometry.attributes,
        n = m.count
      if (n >= m.instanceMatrix.count) continue
      attrs.gait.setXYZW(n, seed + t * 7, k < 1 ? 1 : 0, 0, 0)
      const lx = 0.36 + 0.124 * sin(wave),
        lz = 0.21 + 0.097 * cos(wave)
      attrs.leftGrip.setXYZ(n, lx, fan.flag ? 1.62 : arm, lz)
      attrs.rightGrip.setXYZ(n, -0.367 + 0.144 * cos(wave), amp > 0.19 ? arm - 0.06 : 1.09, 0.164)
      put(m, x, y, z, facing, s)
      if (d < 29 && !balcony) put(shadows, x, 0.062, z, facing, 0.29, 0, 0.43)
      if (fan.flag) {
        const fx = x + s * (lx * cos(facing) + lz * sin(facing)),
          fz = z + s * (-lx * sin(facing) + lz * cos(facing))
        const roll = -0.25 + 0.39 * sin(t * 3.12 + seed)
        put(poles, fx, y + 1.62 * s, fz, facing, s, roll)
        const off = -0.492 * sin(roll) * s
        put(
          flags,
          fx + off * cos(facing),
          y + (1.62 + 0.492 * cos(roll)) * s,
          fz - off * sin(facing),
          facing,
          s,
          roll,
        )
      }
    }
    for (const m of pool) {
      m.instanceMatrix.needsUpdate = true
      const a = m.geometry.attributes
      if (a.gait) a.gait.needsUpdate = a.rightGrip.needsUpdate = a.leftGrip.needsUpdate = true
    }
  }
  return {
    tick,
    get count() {
      return [...far, ...close, ...bodies].reduce((n, m) => n + m.count, 0)
    },
  }
}
