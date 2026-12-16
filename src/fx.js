import { destruido } from './desgaste.js'
import { eyeOffset, halfWidth } from './dimensiones.js'
import { precipitation } from './lluvia.js'
import { lengthOf } from './autos.js'
import { T, scene, camera, clamp, u, lightProfile } from './engine.js'
import { lights, map, trees } from './city.js'
import { bakeStreetLighting, plantGarden, streetProjections } from './iluminacion.js'
import { vehicles, walkers } from './traffic.js'
const lastEye = new T.Vector3()
let drops, garden, projections, glow, glowPos, glowColor, glowSize
export function initFX() {
  bakeStreetLighting(lights, trees, lightProfile)
  if (!lightProfile) garden = plantGarden(map.areas)
  projections = streetProjections(lightProfile)
  drops = precipitation()
  const geo = new T.BufferGeometry()
  glowPos = new Float32Array(3200 * 3)
  glowColor = new Float32Array(3200 * 3)
  glowSize = new Float32Array(3200)
  geo.setAttribute('position', new T.BufferAttribute(glowPos, 3))
  geo.setAttribute('tone', new T.BufferAttribute(glowColor, 3))
  geo.setAttribute('size', new T.BufferAttribute(glowSize, 1))
  glow = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 tone; attribute float size; varying vec3 c;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(size*620./-v.z,2.,152.);c=tone;}`,
      fragmentShader: `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,max(0.,pow(max(1.-d,0.),3.3))*.75);}`,
    }),
  )
  glow.frustumCulled = false
  glow.layers.set(1)
  scene.add(glow)
}
export function effects(dt, r, interior) {
  drops.visible = r > 0.02 && (!interior || camera.position.y > 59)
  let k = 0,
    pos = camera.position,
    night = clamp(u.night.value + 0.22 * u.gold.value + r * 0.2)
  if (garden) garden.visible = !interior && Math.abs(pos.x) < 42 && Math.abs(pos.z + 77) < 52 && pos.y < 24
  const velocity = drops.material.uniforms.cameraVelocity.value
  velocity.subVectors(pos, lastEye).multiplyScalar(1 / Math.max(dt, 0.001))
  // Teleports and camera changes aren't actual travel through the rain.
  if (velocity.lengthSq() > 45 * 45) velocity.set(0, 0, 0)
  lastEye.copy(pos)
  projections(vehicles, walkers, night, r, interior)
  const light = (x, y, z, a, b, c, s) => {
    const i=k*3
    glowPos[i]=x
    glowPos[i+1]=y
    glowPos[i+2]=z
    glowColor[i]=a
    glowColor[i+1]=b
    glowColor[i+2]=c
    glowSize[k++] = s
  }
  const emergency = vehicles.find((v) => v.special === 'same')
  u.siren.value.w = 0
  if (emergency && Math.hypot(emergency.x - pos.x, emergency.z - pos.z) < 113) {
    const t = u.time.value % 1,
      s = t < 0.5 ? -1 : 1
    const pulse = t % 0.5 < 0.105 || (t % 0.5 > 0.18 && t % 0.5 < 0.315) ? 1 : 0.12
    const x = emergency.x + Math.sin(emergency.a) * 0.92 + Math.cos(emergency.a) * s * 0.58
    const z = emergency.z + Math.cos(emergency.a) * 0.92 - Math.sin(emergency.a) * s * 0.58
    u.siren.value.set(x, 2.76, z, pulse * (0.41 + 0.59 * night))
    light(x, 2.811, z, 0.21 * pulse, 1.31 * pulse, 2.5 * pulse, 3.1)
  }
  for (let [x, y, z] of lights)
    if ((x-pos.x)**2 + (z-pos.z)**2 < 155**2) {
      let n = y < 3 ? 1 : night
      light(x, y, z, n, 0.76 * n, 0.43 * n, y < 3 ? 1.2 : 5.4)
    }
  if (night > 0.05)
    for (let o of vehicles) {
      if (
        (o.x-pos.x)**2 + (o.z-pos.z)**2 > 129**2 || destruido(o) ||
        (o.driven && pos.y < 1.6) ||
        (o.occupied === false && !o.driven)
      )
        continue
      let dx = Math.sin(o.a),
        dz = Math.cos(o.a),
        dir = (pos.x - o.x) * dx + (pos.z - o.z) * dz > 0 ? 1 : -1,
        L = (o.bus ? 5.813 : lengthOf(o) - 0.073) * dir
      for (let s of [-1, 1]) {
        let m = (o.bus ? 0.98 : o.id >= 27 ? halfWidth(o) * 0.72 : 0.579) * s
        light(
          o.x + dx * L + m * dz,
          o.bus
            ? 0.829
            : o.special === 'same'
              ? 0.971
              : o.special === 'fiat'
                ? 0.592
                : eyeOffset(o.id) + (dir > 0 ? 0.656 : 0.787),
          o.z + dz * L - m * dx,
          night,
          night * (dir > 0 ? 0.91 : 0.04),
          night * (dir > 0 ? 0.66 : 0.01),
          dir > 0 ? 0.99 : 0.61,
        )
      }
    }
  glow.geometry.setDrawRange(0, k)
  for (let a of Object.values(glow.geometry.attributes)) a.needsUpdate = true
}
