import { destruido } from './desgaste.js'
import { T, Batch, camera, groups, scene, u, material } from './engine.js'
import { halfWidth, lengthOf, profile } from './dimensiones.js'
import { baseLanus, enLanus, limitesLanus } from './lanusPlano.js'

const capitalFrame = [0, 680, 3328, 4704]
const lanusFrame = [
  (limitesLanus.minX + limitesLanus.maxX)/2,
  (limitesLanus.minZ + limitesLanus.maxZ)/2,
  limitesLanus.maxX - limitesLanus.minX + 168,
  limitesLanus.maxZ - limitesLanus.minZ + 168,
]

// One ground-space lookup serves the entire city. R = lamp irradiance,
// G = wall/trunk contact, B = foliage, A = light leaking from shop windows.
// Max blending keeps overlapping buildings and subdivided facades consistent.
export function bakeStreetLighting(lights, trees, lightProfile) {
  const size = lightProfile ? 1280 : 2304
  const scale = size / capitalFrame[2]
  const core = new Uint8Array(size * size * 4)
  const side = lightProfile ? 576 : 1024
  const south = new Uint8Array(side * side * 4)
  const pool = (x, z, radius, channel, power) => {
    if(enLanus(z)) stamp(south,side,lanusFrame,x,z,radius,channel,power)
    else stamp(core,size,capitalFrame,x,z,radius,channel,power)
  }
  function stamp(field,size,[originX,originZ,spanX,spanZ],x,z,radius,channel,power) {
    const cx = (x-originX) * size/spanX + size / 2 - 0.5
    const cz = (z-originZ) * size/spanZ + size / 2 - 0.5
    const rx = radius * size/spanX, rz = radius * size/spanZ
    const minX = Math.max(0, Math.ceil(cx - rx)),
      maxX = Math.min(size - 1, cx + rx)
    const maxZ = Math.min(size - 1, cz + rz)
    for (let j = Math.max(0, Math.ceil(cz - rz)); j <= maxZ; j++) {
      const rr = 1 - ((j - cz)/rz) ** 2
      for (let i = minX; i <= maxX; i++) {
        const weight = rr - ((i - cx)/rx) ** 2
        if (weight <= 0) continue
        const k = (j * size + i) * 4 + channel
        const value = power * weight * weight
        field[k] = channel === 0 ? Math.min(255, field[k] + value) : Math.max(field[k], value)
      }
    }
  }
  for (const [x, y, z] of lights) {
    pool(x, z, y * 2.65, 0, 77)
    pool(x, z, y * 1.53, 0, 133)
  }
  for (const [x, z] of trees) {
    pool(x, z, 6.8, 2, 255)
    pool(x, z, 1.75, 1, 235)
  }
  // Low, broad floodlights at the garden letters and the monument.
  for (const x of [0.5, 5.5]) pool(x, -49, 9, 0, 112)
  for (const x of [-5, 5]) for (const z of [-5, 5]) pool(x, z, 17, 0, 80)
  for (const [mesh] of groups) {
    const { FACADE, FRENTES, SOLID, VIDRIERAS, CORNER, PLASTER } = mesh.material.defines
    if (!(FACADE || FRENTES || SOLID || VIDRIERAS || CORNER || PLASTER)) continue
    // Batch.wall emits two triangles with the base as the first edge.
    const p = mesh.geometry.attributes.position.array
    const idx = mesh.geometry.index.array
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3,
        b = idx[i + 1] * 3,
        c = idx[i + 2] * 3
      if (p[a + 1] > 0.55 || p[b + 1] > 0.55 || p[c + 1] < 1.8) continue
      const dx = p[b] - p[a],
        dz = p[b + 2] - p[a + 2]
      const count = Math.ceil(Math.sqrt(dx * dx + dz * dz) * scale)
      if (count < 1) continue
      for (let j = 0; j <= count; j++) {
        const x = p[a] + (j * dx) / count,
          z = p[a + 2] + (j * dz) / count
        pool(x, z, 2.15, 1, 252)
        if ((VIDRIERAS || CORNER) && j % 2 === 0) pool(x, z, 6.3, 3, 235)
      }
    }
  }
  for(const d of [-10,0,10])pool(-2+d,baseLanus+20,9,0,226)
  for (let i=-70;i<=70;i+=12) {
    for(const x of [-74,-64])pool(x,baseLanus+i,9,0,166)
    pool(-10-i*.28,baseLanus+i,15,0,145)
  }
  pool(-17,baseLanus-16,19,0,229)
  pool(-95,baseLanus-157,16,3,215)
  cityLights?.dispose()
  southLights?.dispose()
  cityLights = texture(core,size)
  southLights = texture(south,side)
  u.streetLight.value = cityLights
}
let cityLights, southLights
export function setStreetLighting(south) {
  u.streetLight.value = south ? southLights : cityLights
  u.streetFrame.value.set(...(south ? lanusFrame : capitalFrame))
}
function texture(field, size) {
  const map = new T.DataTexture(field, size, size)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Clipped blades along the lawn at the north end of Plaza de la República.
// Keep vegetation deterministic without consuming the traffic RNG.
export function plantGarden(areas) {
  const patch = areas.find(
    ([tag, p]) => tag === 'grass' && p.some(([x, z]) => Math.abs(x) < 17 && Math.abs(z + 81) < 8),
  )
  if (!patch) return
  const points = patch[1].map(([x, z]) => new T.Vector2(x, z))
  const triangles = T.ShapeUtils.triangulateShape(points, [])
  const tuft = new Batch()
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3,
      x = Math.cos(a),
      z = Math.sin(a)
    tuft.face(
      [
        [0.046 * x - 0.012 * z, 0, 0.046 * z + 0.012 * x],
        [0.046 * x + 0.012 * z, 0, 0.046 * z - 0.012 * x],
        [0.073 * x, 0.062 + 0.018 * k, 0.073 * z],
      ],
      [0.59, 0.97, 0.52],
      0,
      [0, 0, 1, 0, 0.5, 1],
      [0, 1, 0],
    )
  }
  const budget = 18000
  const grass = new T.InstancedMesh(tuft.geo(), material('grass'), budget)
  const matrix = new T.Matrix4()
  let seed = 32273
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  let n = 0
  for (const [a, b, c] of triangles) {
    const A = points[a],
      B = points[b],
      C = points[c]
    const area = Math.abs((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x)) * 0.5
    for (let i = 0; i < area * 9 && n < budget; i++) {
      const r = Math.sqrt(random()),
        s = random()
      const x = A.x * (1 - r) + B.x * r * (1 - s) + C.x * r * s
      const z = A.y * (1 - r) + B.y * r * (1 - s) + C.y * r * s
      if (z > -52 || z < -102 || Math.abs(x) > 17) continue
      matrix.makeRotationY(random() * 6.283)
      matrix.elements[5] = 0.4 + 0.71 * random()
      matrix.setPosition(x, 0.009, z)
      grass.setMatrixAt(n++, matrix)
    }
  }
  grass.count = n
  grass.layers.set(2)
  scene.add(grass)
  return grass
}

// Moving shadows and beams are projected on the pavement in a single draw.
// A parked car won't keep casting headlights after its driver steps out.
const projectVertex = `
attribute vec4 origin,shape;
uniform mat4 lightVP;
uniform highp sampler2DShadow sunlightDepth;
uniform vec3 sun;
uniform float day,gold,night,rain,clouds;
varying vec2 st,sweep;
varying vec4 box;
varying float intensity;
varying vec2 world;
void main(){
 vec2 fwd=origin.zw,side=vec2(fwd.y,-fwd.x);
 box=shape;
 sweep=vec2(0.);
 float range=length(origin.xy-cameraPosition.xz);
 if(shape.w<1.5){
   vec2 offsetXZ=-sun.xz/max(.29,sun.y)*shape.z;
   sweep=vec2(dot(offsetXZ,side),dot(offsetXZ,fwd));
   st=position.xy*(shape.xy+abs(sweep)*.5+.32)+sweep*.5;
   vec3 q=(lightVP*vec4(origin.x,.39,origin.y,1.)).xyz*.5+.5;
   intensity=texture(sunlightDepth,q)*day*(1.-max(rain,clouds))*(1.-smoothstep(52.,83.,range));
 } else {
   bool front=shape.w<2.5;
   float depth=front?8.2:2.46;
   st=vec2(position.x*(shape.x+(front?2.74:1.16)),(position.y+1.)*.5*depth);
   intensity=min(1.,night+.23*gold+.25*rain)*(1.-smoothstep(43.,76.,range));
   if(!front)intensity*=shape.z;
 }
 float z=shape.w<1.5?st.y:(shape.w<2.5?1.:-1.)*(shape.y-.19+st.y);
 world=origin.xy+st.x*side+z*fwd;
 gl_Position=projectionMatrix*viewMatrix*vec4(world.x,.046,world.y,1.);
}`

const projectFragment = `
uniform float rain;
uniform sampler2D normalTex;
varying vec2 st,sweep,world;
varying vec4 box;
varying float intensity;
float segment(vec2 a,vec2 b){
 vec2 d=b-a;
 return length(st-a-d*clamp(dot(st-a,d)/max(.0001,dot(d,d)),0.,1.));
}
void main(){
 if(box.w<1.5){
   float shade;
   if(box.w<.5){
     // Sweep the footprint toward the roof outline along the solar vector.
     vec2 axis=sweep/box.xy;
     float t=clamp(dot(st/box.xy,axis)/max(.00001,dot(axis,axis)),0.,1.);
     vec2 shrink=box.z>2.?vec2(.058):vec2(.19,.41);
     vec2 edge=abs(st-t*sweep)-box.xy*(1.-shrink*smoothstep(.5,1.,t))+.23;
     shade=1.-smoothstep(.077,.389,length(max(edge,0.)));
   } else {
     vec2 leg=vec2(.094,.033);
     float feet=min(segment(leg,.5*sweep),segment(-leg,.5*sweep))-.097;
     float torso=segment(.49*sweep,.806*sweep)-.205;
     float head=length(st-.921*sweep)-.118;
     shade=1.-smoothstep(-.062,.105,min(feet,min(torso,head)));
   }
   float a=.378*shade*intensity;
   gl_FragColor=vec4(vec3(.084,.106,.145)*a,a);
 } else {
   bool front=box.w<2.5;
   float radius=front?.63+.258*st.y:.468+.23*st.y;
   float falloff=1.-smoothstep(.44,front?8.2:2.46,st.y);
   float d=abs(abs(st.x)-box.x*.67);
   float cone=(1.-smoothstep(.0,radius,d))*falloff*smoothstep(.02,.52,st.y);
   float grain=texture2D(normalTex,world*.23).r;
   vec3 tint=front?vec3(.142,.127,.096):vec3(.182,.014,.007);
   gl_FragColor=vec4(tint*intensity*cone*(.58+.79*grain+rain*.41),0.);
 }
}`

export function streetProjections(lightProfile) {
  const limit = lightProfile ? 280 : 650
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 2, 3, 0])
  const attribute = () =>
    new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4).setUsage(T.DynamicDrawUsage)
  const origin = attribute(),
    shape = attribute()
  geo.setAttribute('origin', origin)
  geo.setAttribute('shape', shape)
  geo.instanceCount = 0
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: projectVertex,
      fragmentShader: projectFragment,
      depthWrite: false,
      transparent: true,
      premultipliedAlpha: true,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  )
  mesh.layers.set(2)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  scene.add(mesh)
  return (vehicles, walkers, night, rain, interior) => {
    const pos = camera.position
    mesh.visible = !interior && pos.y < 22
    if (!mesh.visible) return
    const sunny = u.day.value > 0.04 && Math.max(rain, u.clouds.value) < 0.97
    const range = lightProfile ? 43 : 83
    let count = 0
    for (const o of vehicles) {
      if (count + 3 > limit) break
      if ((o.x - pos.x) ** 2 + (o.z - pos.z) ** 2 > range * range || o.platform > 0.2) continue
      const x = Math.sin(o.a),
        z = Math.cos(o.a)
      const w = halfWidth(o),
        l = lengthOf(o)
      if (sunny) {
        const h = o.bus ? 3.08 : o.special === 'same' ? 2.62 : profile(o.id)?.height || 1.49
        origin.setXYZW(count, o.x, o.z, x, z)
        shape.setXYZW(count++, w, l, h, 0)
      }
      if (night > 0.035 && (o.occupied !== false || o.driven) && !destruido(o)) {
        if (!o.driven) {
          origin.setXYZW(count, o.x, o.z, x, z)
          shape.setXYZW(count++, w, l, 0, 2)
        }
        origin.setXYZW(count, o.x, o.z, x, z)
        shape.setXYZW(count++, w, l, Math.abs(o.speed) < 1 ? 1 : 0.38, 3)
      }
    }
    if (sunny)
      for (const o of walkers) {
        if (count >= limit) break
        if (o.absent || o.invisible || o.noBlob || o.seat || o.fall || o.inCabin || o.platform > 0.2) continue
        if ((o.x - pos.x) ** 2 + (o.z - pos.z) ** 2 > range * range) continue
        origin.setXYZW(count, o.x, o.z, Math.sin(o.a), Math.cos(o.a))
        shape.setXYZW(count++, 0.24, 0.24, 1.72 * (o.scale || 1), 1)
      }
    geo.instanceCount = count
    origin.needsUpdate = shape.needsUpdate = true
  }
}
