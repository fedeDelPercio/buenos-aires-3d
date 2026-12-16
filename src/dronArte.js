import { T, scene, camera, u } from './engine.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const tau = Math.PI * 2,
  pi = Math.PI
const graphite = 0x252c37,
  carbon = 0x11151d,
  steel = 0xa8b7c8,
  gunmetal = 0x52606f
const trim = [0xe4e6df, 0xffab21, 0x983548]
const lights = [0xff4223, 0xff931c, 0xbe57ff]
const radius = [0.8, 1.08, 1.95]
const lens = [0.557, 0.635, 0.688]
const hex = (c) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

// Each airframe is a single indexed mesh. The moving hoops and fan vanes
// carry their own pivot, so the animation does not need a draw per part.
export function shell(kind) {
  const position = [],
    normal = [],
    paint = [],
    pivot = [],
    ix = []
  const coat = trim[kind],
    led = lights[kind],
    zero = [0, 0, 0, 0]
  function part(g, x, y, z, c, finish = 0, rot = [0, 0, 0], motor = zero) {
    const offset = position.length / 3
    const rgb = hex(c)
    g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(x, y, z)
    const p = g.attributes.position,
      n = g.attributes.normal
    for (let j = 0; j < p.count; j++) {
      position.push(p.getX(j), p.getY(j), p.getZ(j))
      normal.push(n.getX(j), n.getY(j), n.getZ(j))
      paint.push(...rgb, finish)
      pivot.push(...motor)
    }
    if (g.index) for (const index of g.index.array) ix.push(index + offset)
    else for (let j = 0; j < p.count; j++) ix.push(j + offset)
    g.dispose()
  }
  function block(x, y, z, w, h, d, c, finish = 0, bevel = 0, roll = 0, motor) {
    const g = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new T.BoxGeometry(w, h, d)
    part(g, x, y, z, c, finish, [0, 0, roll], motor)
  }
  function disc(x, y, z, r, h, c, finish = 1, seg = 20, tip = r, hor = false, motor) {
    part(new T.CylinderGeometry(tip, r, h, seg), x, y, z, c, finish, [hor ? 0 : pi / 2, 0, 0], motor)
  }
  function hoop(x, y, z, r, w, c, finish = 1, hor = false, motor, arc = tau, rot = 0) {
    const g = new T.TorusGeometry(r, w, 6, Math.max(6, Math.ceil((32 * arc) / tau)), arc)
    g.rotateZ(rot)
    part(g, x, y, z, c, finish, [hor ? pi / 2 : 0, 0, 0], motor)
  }
  function orb(x, y, z, w, h, d, c, finish) {
    part(new T.SphereGeometry(1, 20, 12).scale(w, h, d), x, y, z, c, finish)
  }
  function hover(x, y, z, r, dir) {
    const motor = [x, y, z, dir * 15.8]
    disc(x, y, z, r, 0.119, graphite, 0, 24, r * 0.96, true)
    disc(x, y + 0.057, z, r * 0.91, 0.019, carbon, 0, 24, r * 0.93, true)
    disc(x, y - 0.067, z, r * 0.78, 0.032, gunmetal, 1, 16, r * 0.87, true)
    hoop(x, y - 0.087, z, r * 0.65, 0.014, led, 2, true)
    hoop(x, y + 0.049, z, r * 0.97, 0.025, coat, 1, true)
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7
      const g = new T.BoxGeometry(r * 0.62, 0.03, r * 0.149)
      g.rotateX(0.26).rotateY(-a + 0.38 * dir)
      part(g, x + Math.cos(a) * r * 0.49, y + 0.073, z + Math.sin(a) * r * 0.49, steel, 1, [0, 0, 0], motor)
    }
    disc(x, y + 0.08, z, r * 0.21, 0.094, steel, 1, 12, r * 0.13, true)
    for (let j = 0; j < 4; j++) hoop(x, y, z, r * 1.009, 0.009, led, 2, true, zero, 0.62, (j * pi) / 2 + 0.2)
  }
  function eye(z, r) {
    // Curved smoked crystal, nested anodised rims, shutter and diode.
    const motor = [0, 0, 0, kind === 2 ? -1.5 : 1.7]
    disc(0, 0, z - 0.112, r * 1.2, 0.12, graphite, 0, 12, r * 1.11)
    disc(0, 0, z - 0.045, r * 1.04, 0.042, steel, 1, 24, r)
    disc(0, 0, z - 0.014, r, 0.047, carbon, 0, 32, r * 0.95)
    hoop(0, 0, z, r * 0.92, 0.019, gunmetal)
    hoop(0, 0, z + 0.014, r * 0.724, 0.014, led, 2)
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12
      const b = j % 3 === 0
      block(
        Math.sin(a) * r * 0.896,
        Math.cos(a) * r * 0.896,
        z + 0.02,
        b ? 0.038 : 0.016,
        b ? 0.052 : 0.031,
        0.017,
        b ? led : steel,
        b ? 2 : 1,
        0,
        -a,
        motor,
      )
    }
    orb(0, 0, z + 0.003, r * 0.604, r * 0.604, 0.059, 0x420d24, 3)
    disc(0, 0, z + 0.058, r * 0.29, 0.016, led, 2)
    disc(0, 0, z + 0.071, r * 0.135, 0.01, 0xffe6cd, 2)
  }
  if (kind === 0) {
    orb(0, 0.016, -0.042, 0.54, 0.423, 0.511, graphite, 1)
    block(0, 0.15, -0.014, 0.967, 0.552, 0.79, coat, 1, 0.161)
    block(0, 0.389, -0.027, 0.81, 0.114, 0.642, graphite, 0, 0.053)
    block(0, 0.447, 0.036, 0.279, 0.028, 0.409, 0xe7542b, 1, 0.01)
    block(0, -0.259, 0.069, 0.758, 0.248, 0.604, coat, 1, 0.107)
    for (const s of [-1, 1]) {
      const roll = s * 0.22
      block(s * 0.59, 0.095, -0.07, 0.557, 0.16, 0.285, gunmetal, 1, 0.045, roll)
      block(s * 0.57, 0.167, -0.055, 0.525, 0.079, 0.307, coat, 1, 0.03, roll)
      hover(s * 0.815, 0.16, -0.08, 0.278, s)
      block(s * 0.459, 0.038, 0.308, 0.14, 0.227, 0.193, graphite, 0, 0.044, -roll)
      block(s * 0.44, 0.136, 0.415, 0.101, 0.036, 0.03, led, 2, 0.009, -roll)
      for (let j = 0; j < 4; j++)
        block(s * 0.413, -0.048 + j * 0.032, 0.414, 0.092, 0.012, 0.023, steel, 1, 0, -roll)
      block(s * 0.336, -0.277, 0.294, 0.169, 0.101, 0.249, graphite, 0, 0.038, roll)
      disc(s * 0.327, -0.271, 0.425, 0.043, 0.041, carbon, 0, 10)
      disc(s * 0.327, -0.271, 0.449, 0.019, 0.011, led, 2, 8)
      block(s * 0.249, -0.399, -0.202, 0.079, 0.241, 0.13, gunmetal, 1, 0.021, -roll)
      block(s * 0.282, -0.506, -0.133, 0.095, 0.052, 0.279, carbon, 0, 0.018)
    }
    eye(0.479, 0.273)
  } else if (kind === 1) {
    block(0, 0, -0.091, 1.171, 1.012, 0.908, carbon, 0, 0.22)
    block(0, 0.368, -0.017, 1.41, 0.431, 0.804, gunmetal, 1, 0.134)
    block(0, 0.486, 0.074, 1.012, 0.27, 0.836, coat, 1, 0.085)
    block(0, 0.61, 0.015, 0.426, 0.077, 0.765, graphite, 0, 0.029)
    block(0, -0.442, 0.06, 0.837, 0.244, 0.778, gunmetal, 1, 0.076)
    for (const s of [-1, 1]) {
      block(s * 0.69, -0.026, -0.096, 0.466, 0.789, 0.652, graphite, 0, 0.094, -s * 0.14)
      block(s * 0.746, 0.021, 0.242, 0.38, 0.728, 0.249, coat, 1, 0.076, -s * 0.1)
      block(s * 0.77, 0.154, 0.369, 0.301, 0.266, 0.047, graphite, 0, 0.021, -s * 0.1)
      for (let j = 0; j < 4; j++)
        block(s * 0.77, 0.073 + j * 0.054, 0.398, 0.255, 0.017, 0.018, steel, 1, 0, -s * 0.1)
      for (let j = 0; j < 3; j++)
        block(s * (0.653 + j * 0.081), -0.173, 0.372, 0.041, 0.156, 0.009, carbon, 0, 0, -0.26)
      block(s * 0.637, -0.363, 0.291, 0.304, 0.129, 0.229, graphite, 0, 0.041, s * 0.22)
      block(s * 0.64, -0.349, 0.414, 0.239, 0.042, 0.016, led, 2, 0.006, s * 0.22)
      hover(s * 0.813, -0.46, -0.095, 0.285, s)
      hover(s * 0.731, 0.398, -0.335, 0.233, -s)
      block(s * 0.446, 0.546, 0.495, 0.147, 0.037, 0.021, led, 2)
      for (let j = 0; j < 4; j++) {
        const a = (j * pi) / 2 + pi / 4
        disc(s * 0.742 + 0.154 * Math.cos(a), -0.11 + 0.271 * Math.sin(a), 0.384, 0.018, 0.024, steel, 1, 6)
      }
    }
    eye(0.554, 0.362)
  } else {
    // A broad mothership silhouette. Two contra-rotating ribbons fold around
    // the central lens and a suspended ring turns around the horizontal axis.
    const gold = 0xb5905b
    orb(0, 0, -0.052, 0.754, 0.695, 0.605, 0x343044, 1)
    disc(0, 0, 0.082, 0.698, 0.696, graphite, 1, 10, 0.542)
    for (const s of [-1, 1]) {
      const spin = [0, 0, 0, s * 1.088]
      for (let j = 0; j < 3; j++) {
        const a = (tau * j) / 3
        hoop(0, 0, s * 0.116, s < 0 ? 0.892 : 0.819, 0.061, s < 0 ? gold : coat, 1, false, spin, 1.78, a)
        hoop(0, 0, s * 0.116 + 0.061, s < 0 ? 0.892 : 0.819, 0.012, led, 2, false, spin, 1.42, a + 0.18)
        block(
          0.866 * Math.cos(a),
          0.866 * Math.sin(a),
          s * 0.116,
          0.23,
          0.114,
          0.18,
          gunmetal,
          1,
          0.021,
          a,
          spin,
        )
      }
      block(s * 0.731, -0.044, -0.24, 0.756, 0.416, 0.586, graphite, 1, 0.066, -s * 0.22)
      block(s * 0.831, 0.074, 0.036, 0.384, 0.553, 0.29, coat, 1, 0.084, s * 0.236)
      block(s * 0.82, 0.039, 0.191, 0.29, 0.327, 0.037, carbon, 0, 0.02, s * 0.236)
      for (let j = 0; j < 5; j++)
        block(
          s * 0.82,
          -0.071 + 0.058 * j,
          0.211,
          0.246,
          0.025,
          0.014,
          j === 2 ? led : gold,
          j === 2 ? 2 : 1,
          0,
          s * 0.236,
        )
      block(s * 1.063, -0.032, -0.105, 0.267, 0.946, 0.421, graphite, 1, 0.062, -s * 0.26)
      block(s * 1.09, 0.182, 0.12, 0.209, 0.532, 0.087, steel, 1, 0.04, -s * 0.26)
      block(s * 1.098, 0.172, 0.166, 0.057, 0.499, 0.015, led, 2, 0, -s * 0.26)
      hover(s * 0.959, -0.449, -0.11, 0.283, s)
      hover(s * 0.927, 0.478, -0.201, 0.238, -s)
      block(s * 0.451, 0.522, 0.302, 0.324, 0.214, 0.339, coat, 1, 0.036, -s * 0.433)
      block(s * 0.451, 0.522, 0.479, 0.228, 0.046, 0.02, led, 2, 0, -s * 0.433)
    }
    hoop(0, -0.48, 0, 0.787, 0.021, gold, 1, true)
    eye(0.604, 0.437)
  }
  const g = new T.BufferGeometry()
  for (const [name, list, size] of [
    ['position', position, 3],
    ['normal', normal, 3],
    ['paint', paint, 4],
    ['pivot', pivot, 4],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(list, size))
  g.setIndex(ix)
  g.computeBoundingSphere()
  return g
}

const vertexShader = `
 attribute vec4 paint,pivot;
 varying vec3 N,P,L;
 varying vec4 pigment;
 uniform float time;
 void main(){
   vec3 v=position, n=normal;
   if(abs(pivot.w)>.01){
     float a=time*pivot.w;
     mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
     if(abs(pivot.w)>4.){
       v.xz=pivot.xz+rot*(v.xz-pivot.xz);n.xz=rot*n.xz;
     }else{
       v.xy=rot*v.xy;n.xy=rot*n.xy;
     }
   }
   L=position;P=(modelMatrix*vec4(v,1.)).xyz;
   N=normalize(mat3(modelMatrix)*n);
   pigment=paint;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
const fragmentShader = `
 uniform float day,night,gold,rain,time,charge,hit,health;
 uniform vec3 sun,haze,led;
 varying vec3 N,P,L;
 varying vec4 pigment;
 float grain(vec3 p){
   p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 void main(){
   vec3 n=normalize(N),v=normalize(cameraPosition-P);
   vec3 ref=reflect(-v,n);
   vec3 warm=mix(vec3(1.,.98,.952),vec3(1.14,.81,.59),gold);
   vec3 env=mix(vec3(.157,.136,.143),haze*vec3(.81,.92,1.08),smoothstep(-.2,.3,ref.y));
   float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
   float metal=step(.5,pigment.w);
   float noise=grain(floor(L*148.));
   float grainDetail=grain(floor(L*vec3(198.,1500.,294.)));
   float diffuse=max(0.,dot(n,sun));
   float shine=pow(max(dot(sun,ref),0.),mix(19.,81.,metal));
   float bleached=(.048*noise+.044*grainDetail-.048)*smoothstep(.04,.82,metal);
   float glow=clamp(charge*(.93+.07*cos(time*26.)),0.,1.);
   vec3 base=max(vec3(.021),pigment.rgb+bleached)*(1.-(1.-health)*.24*(.62+noise));
   vec3 ambient=mix(vec3(.34,.38,.46),vec3(.64,.69,.76),day)*(.844+.21*n.y);
   vec3 c=base*(ambient+warm*day*diffuse*(.526-.34*rain));
   c+=env*(.046+metal*.086+.32*rim+.093*rain);
   c+=warm*shine*day*(1.-rain*.75)*(.21+metal*.634);
   c+=vec3(.35,.52,.88)*night*rim*.32;
   if(pigment.w>2.5){
     c=mix(led*.124,env,.146+.653*rim)+shine*warm*.87;
   }else if(pigment.w>1.5){
     c=pigment.rgb*(1.06+.36*glow)+glow*.6;
   }
   c+=led*(glow*.52+.067*(1.-day))*max(0.,n.z*.5+.5)*smoothstep(.005,.58,L.z);
   c+=hit*vec3(1.,.53,.24)*.78;
   c=mix(c,haze,smoothstep(45.,162.,length(P-cameraPosition)));
   gl_FragColor=vec4(c,1.);
 }`

function aircraft(geometry, kind) {
  const m = new T.ShaderMaterial({
    uniforms: {
      time: u.time,
      sun: u.sun,
      day: u.day,
      night: u.night,
      gold: u.gold,
      rain: u.rain,
      haze: u.haze,
      led: { value: V(...hex(lights[kind])) },
      health: { value: 1 },
      charge: { value: 0 },
      hit: { value: 0 },
    },
    vertexShader,
    fragmentShader,
  })
  const model = new T.Mesh(geometry, m)
  model.layers.set(1)
  model.scale.setScalar(radius[kind])
  model.name = ['Centella', 'Custodio', 'Corona'][kind]
  return model
}

function pool(g, m, n, layer = 1) {
  const obj = new T.InstancedMesh(g, m, n)
  obj.layers.set(layer)
  obj.setColorAt(0, new T.Color(0xffffff))
  obj.count = 0
  obj.frustumCulled = false
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  obj.instanceColor.setUsage(T.DynamicDrawUsage)
  return obj
}

// Soft, depth-tested effects drawn in a handful of batches. Instanced planes
// are camera-facing or horizontal, never visible through the scenery.
function soft(flat = false) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: flat ? T.NormalBlending : T.AdditiveBlending,
    vertexShader: `
     varying vec3 rgb;
     varying vec2 coords;
     void main(){
       vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);
       coords=uv*2.-1.;rgb=instanceColor;
       gl_Position=projectionMatrix*viewMatrix*wp;
     }`,
    fragmentShader: `
     varying vec3 rgb;
     varying vec2 coords;
     void main(){
       float d=dot(coords,coords);
       if(d>1.) discard;
       ${
         flat
           ? 'gl_FragColor=vec4(.027,.042,.068,rgb.r*pow(1.-d,1.8));'
           : 'gl_FragColor=vec4(rgb*(.92*exp(-d*15.)+.26*pow(1.-d,3.6)),1.);'
       }
     }`,
  })
}

export function dronArte() {
  const group = new T.Group()
  group.name = 'Pulsos · Enjambre'
  scene.add(group)
  const models = new Map(),
    hulls = [],
    spares = [[], [], []],
    debris = []
  const flashes = pool(new T.PlaneGeometry(1, 1), soft(), 245)
  const shades = pool(new T.PlaneGeometry(1, 1).rotateX(-pi / 2), soft(true), 12, 2)
  const cores = pool(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial(), 12)
  const shrapnel = pool(new T.TetrahedronGeometry(1), new T.MeshBasicMaterial({ side: T.DoubleSide }), 158)
  flashes.renderOrder = 17
  shades.renderOrder = 1
  const batches = [flashes, shades, cores, shrapnel]
  const stub = new T.Object3D(),
    col = new T.Color(),
    unit = new T.Quaternion(),
    eyePos = V()
  group.add(...batches)
  function stamp(pool, x, y, z, w, h, d, c, k = 1, rot = unit) {
    const i = pool.count
    if (i >= pool.instanceMatrix.count) return
    stub.position.set(x, y, z)
    stub.quaternion.copy(rot)
    stub.scale.set(w, h, d)
    stub.updateMatrix()
    pool.setMatrixAt(i, stub.matrix)
    col.setHex(c, T.NoColorSpace).multiplyScalar(k)
    pool.setColorAt(i, col)
    pool.count++
  }
  function glow(x, y, z, d, c, k) {
    stamp(flashes, x, y, z, d, d, 1, c, k, camera.quaternion)
  }
  function drawDrone(o) {
    const { kind, id, r, x, y, z } = o
    let m = models.get(id)
    if (!m) {
      if (!hulls[kind]) hulls[kind] = shell(kind)
      m = spares[kind].pop()
      if (!m) {
        m = aircraft(hulls[kind], kind)
        m.userData.kind = kind
        group.add(m)
      }
      m.visible = true
      models.set(id, m)
    }
    const uni = m.material.uniforms
    uni.health.value = o.hp / o.max
    uni.charge.value = o.charge
    uni.hit.value = o.flash
    m.position.set(x, y, z)
    m.rotation.set(o.pitch, o.a, o.roll, 'YXZ')
    const penumbra = r * 2.85 + 0.17 * y
    stamp(shades, x, 0.063, z, penumbra, 1, penumbra * 0.85, 0xffffff, 0.226 + 0.134 * u.day.value)
    const sun = u.sun.value
    if (u.day.value > 0.02) {
      const reach = Math.min(3, 1 / Math.max(0.13, sun.y)) * y
      stamp(
        shades,
        x - sun.x * reach,
        0.065,
        z - sun.z * reach,
        penumbra * 1.37,
        1,
        penumbra * 0.83,
        0xffffff,
        0.29 * u.day.value,
      )
    }
    eyePos
      .set(0, 0, r * lens[kind])
      .applyQuaternion(m.quaternion)
      .add(m.position)
    glow(
      eyePos.x,
      eyePos.y,
      eyePos.z,
      r * (1.02 + o.charge * 1.97 + o.flash * 0.75),
      lights[kind],
      0.68 + 0.95 * o.charge,
    )
    if (o.charge > 0.05) glow(eyePos.x, eyePos.y, eyePos.z, r * (0.21 + 0.56 * o.charge), 0xffdebf, o.charge)
  }
  function recycle(id) {
    const node = models.get(id)
    if (!node) return
    node.visible = false
    spares[node.userData.kind].push(node)
    models.delete(id)
  }
  function destroy(o) {
    recycle(o.id)
    debris.push({ x: o.x, y: o.y, z: o.z, r: o.r, kind: o.kind, age: 0, blast: true, life: 0.54 })
    for (let i = 0; i < (o.kind === 2 ? 40 : 24); i++) {
      const a = i * 2.399963 + o.id * 1.18
      const b = 1.7 + Math.random() * 4.3
      const spark = i % 3 !== 0
      debris.push({
        x: o.x,
        y: o.y,
        z: o.z,
        kind: o.kind,
        age: 0,
        spark,
        life: spark ? 0.53 + 0.49 * Math.random() : 1.09 + 0.55 * Math.random(),
        dx: Math.sin(a) * b,
        dy: -1.1 + Math.random() * 6,
        dz: Math.cos(a) * b,
        r: o.r * (spark ? 0.042 : 0.126) * (0.63 + Math.random()),
        azimuth: a,
        tilt: i * 4.23,
        shade: i % 2 ? trim[o.kind] : gunmetal,
      })
    }
    if (debris.length > 192) debris.splice(0, debris.length - 192)
  }
  const axis = new T.Quaternion(),
    roll = new T.Euler()
  function render(dt, targets, shots) {
    group.visible = !!(targets.length || shots.length || debris.length)
    for (const batch of batches) batch.count = 0
    if (!group.visible) return
    for (const t of targets) drawDrone(t)
    for (const t of shots) {
      const s = t.kind === 2 ? 1.36 : 1
      stamp(cores, t.x, t.y, t.z, 0.098 * s, 0.098 * s, 0.098 * s, 0xffffff)
      glow(t.x, t.y, t.z, 1.98 * s, lights[t.kind], 1.31)
      for (let j = 1; j < 7; j++) {
        const k = 1 - j / 7
        glow(
          t.x - t.dx * j * 0.013,
          t.y - t.dy * j * 0.013,
          t.z - t.dz * j * 0.013,
          0.92 * s * k,
          lights[t.kind],
          k * 0.95,
        )
      }
    }
    for (let j = debris.length - 1; j >= 0; j--) {
      const f = debris[j]
      f.age += dt
      const k = 1 - f.age / f.life
      if (k < 0) {
        debris.splice(j, 1)
        continue
      }
      if (f.blast) {
        glow(f.x, f.y, f.z, f.r * (2.3 + 7 * (1 - k)), lights[f.kind], k * k * 2.92)
        glow(f.x, f.y, f.z, f.r * (1.01 + 4 * (1 - k)), 0xffd9a2, k * k * 3.8)
        continue
      }
      f.dy -= dt * 9.8
      f.x += f.dx * dt
      f.y += f.dy * dt
      f.z += f.dz * dt
      if (f.y < 0.072) {
        f.y = 0.072
        f.dy = Math.abs(f.dy) * 0.21
        f.dx *= 0.53
        f.dz *= 0.53
      }
      const s = f.r * Math.min(1, k * 3)
      axis.setFromEuler(roll.set(f.azimuth + f.age * 11, f.tilt + f.age * 7, f.tilt))
      stamp(shrapnel, f.x, f.y, f.z, s, 0.62 * s, 1.8 * s, f.spark ? 0xffdf91 : f.shade, 1, axis)
      if (f.spark) glow(f.x, f.y, f.z, 0.34 * k, 0xff611a, 1.89 * k)
    }
    for (const b of batches)
      if (b.count) {
        b.instanceMatrix.needsUpdate = true
        b.instanceColor.needsUpdate = true
      }
  }
  function clear() {
    for (const id of models.keys()) recycle(id)
    group.visible = false
    debris.length = 0
    for (const obj of batches) obj.count = 0
  }
  return { render, destroy, clear }
}
