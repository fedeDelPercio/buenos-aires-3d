import { T, Batch, u, TAU } from './engine.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Geometry is relative to the seat anchors used by invitados.js, in metres.
// Keep the material grain attached to the trim even when the car is moving.
const vertex = `
attribute vec4 tint;
varying vec3 positionLocal, eye, worldNormal;
varying vec4 surface;
void main(){
  surface=tint;
  positionLocal=position;
  vec4 world=modelMatrix*vec4(position,1.);
  eye=cameraPosition-world.xyz;
  worldNormal=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*world;
}`
const fragment = `
uniform float day, gold, rain, time;
uniform vec3 sun;
varying vec3 positionLocal, eye, worldNormal;
varying vec4 surface;
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec3 p=positionLocal,V=normalize(eye),N=normalize(worldNormal);
  float facing=abs(dot(V,N));
  if(dot(V,N)<0.)N=-N;
  float f=pow(1.-facing,3.);
  float dist=length(eye);
  vec3 lamp=mix(vec3(.64,.78,1.),mix(vec3(1.),vec3(1.16,.94,.78),gold),day);
  #ifdef GLASS
    vec2 uv=surface.w>.5?p.xy:p.zy;
    float border=1.-smoothstep(.00,.035,min(p.y-.848,1.497-p.y));
    float spec=pow(max(0.,dot(reflect(-V,N),sun)),50.)*day*(1.-rain);
    vec3 tint=mix(vec3(.16,.225,.28),vec3(.56,.689,.733),day);
    float a=.044+.15*f+.04*border+.16*spec;
    tint+=spec*vec3(.3,.22,.12);
    if(surface.w>.5){
       // Fine copper demister traces on the inside of the rear window.
       vec2 lines=p.xy*vec2(1.,21.);
       float stripe=abs(fract(lines.y+.5)-.5);
       float aa=max(.012,fwidth(lines.y));
       float trace=1.-smoothstep(.0,aa,stripe);
       trace*=.25*min(1.,.032/aa)*smoothstep(.938,1.,p.y)*(1.-smoothstep(1.41,1.47,p.y));
       tint=mix(tint,vec3(.185,.094,.061),trace*3.6);
       a+=trace;
       // Ceramic edge dots on the rear window fade towards the centre.
       float edge=max(smoothstep(1.39,1.471,p.y),smoothstep(.53,.579,abs(p.x)+.21*(p.y-1.478)));
       float dotMask=length(fract(p.xy*vec2(138.,170.))-.5);
       float frit=(1.-smoothstep(.23*edge,.49*edge+.001,dotMask))*edge;
       tint=mix(tint,vec3(.08),frit);
       a+=frit*.67;
    }
    if(rain>.01){
      vec2 q=uv*vec2(55.,40.);
      vec2 cell=floor(q);
      float seed=hash(cell);
      float drift=fract(time*(.15+.32*seed)+seed*11.);
      vec2 drop=fract(q)-vec2(.25+.5*hash(cell+11.),.74-.49*pow(drift,4.));
      float size=(.03+.145*seed)*smoothstep(.0,.2,drift)*(1.-smoothstep(.86,1.,drift));
      float wet=(1.-smoothstep(.64,1.,length(drop)/max(.001,size)))*rain;
      float rim=exp(-26.*dot(drop/max(size,.001)-vec2(-.32,.28),drop/max(size,.001)-vec2(-.32,.28)));
      tint=mix(tint,vec3(.115+.86*rim),wet);
      a+=wet*.42;
    }
    gl_FragColor=vec4(tint,a);
  #else
    float upper=smoothstep(.28,1.2,p.y);
    float dome=.835+.115*N.y+.08*abs(N.x);
    float sideLight=smoothstep(.74,1.24,p.y)*(.15+.82*max(dot(N,sun),0.))*(.185+.175*day)*(1.-.53*rain);
    float occlusion=.59+.42*upper;
    float sheen=pow(clamp(reflect(-V,N).y*.5+.5,0.,1.),6.);
    vec3 base=surface.rgb;
    float leather=step(.5,surface.w)*(1.-step(1.5,surface.w));
    float metal=step(2.5,surface.w)*(1.-step(3.5,surface.w));
    float ac=hash(floor((p.xy+p.z*vec2(-.61,.4))*620.))-.5;
    if(surface.w>1.5 && surface.w<2.5){
       // Upholstery weave and micro-perforation. Fade as it becomes subpixel.
       vec2 uv=vec2(p.x,p.y+p.z*.66)*vec2(120.,153.);
       float show=1.-smoothstep(.26,.9,length(fwidth(uv)));
       uv.x+=.5*mod(floor(uv.y),2.);
       float pores=1.-smoothstep(.069,.20,length(fract(uv)-.5));
       base*=1.-.36*pores*show;
       ac*=1.96;
    }
    vec3 color=base*(dome+sideLight)*occlusion*lamp*(.65+.49*day);
    color+=vec3(.072+.032*leather+.16*metal)*(f+.61*sheen)*(.39+.61*day)*occlusion;
    color*=1.-metal*.39*(1.-abs(dot(V,N)));
    color+=vec3(.96,.97,1.)*metal*pow(max(0.,dot(reflect(-V,N),sun)),28.)*.31*day;
    color+=ac*(.012+.018*leather)*clamp(1.25-dist*.46,.21,1.);
    if(surface.w>3.5) color=base*(.89+.21*day);
    gl_FragColor=vec4(color,1.);
  #endif
}`
function mesh(dash, g, material) {
  const m = new T.Mesh(g.geo(), material)
  m.layers.set(1)
  dash.add(m)
  return m
}

// Lofted rounded cross-sections for cushions with tapered bolsters. Each ring
// stores height, half width, spine Z, front depth and rear depth.
function upholstery(g, x, rows, cloth, edge, back, detail = 28) {
  function station(row, i) {
    const [y, w, z, f, b] = rows[row]
    const s = Math.sin((i * TAU) / detail),
      c = Math.cos((i * TAU) / detail)
    const width = Math.sign(s) * Math.pow(Math.abs(s), 0.526)
    const depth = Math.sign(c) * Math.pow(Math.abs(c), 0.526)
    const pad =
      c > 0 && y > 0.475 && y < 1.12 ? 0.021 * Math.exp(-Math.pow((Math.abs(width) - 0.81) * 6, 2)) : 0
    return [x + w * width, y, z + (c > 0 ? f : b) * depth + pad]
  }
  const ring = rows.map((_, row) => Array.from({ length: detail }, (_, i) => station(row, i)))
  const normals = ring.map((r, j) =>
    r.map((_, i) => {
      const right = r[(i + 1) % detail],
        left = r[(i + detail - 1) % detail]
      const down = ring[Math.max(j - 1, 0)][i],
        up = ring[Math.min(j + 1, ring.length - 1)][i]
      const a = new T.Vector3().fromArray(right).sub(new T.Vector3().fromArray(left))
      const b = new T.Vector3().fromArray(up).sub(new T.Vector3().fromArray(down))
      return a.cross(b).normalize().toArray()
    }),
  )
  for (let j = 0; j < rows.length - 1; j++) {
    for (let i = 0; i < detail; i++) {
      const next = (i + 1) % detail
      const side = Math.cos(((i + 0.5) * TAU) / detail)
      const center = side > 0.86 && j !== 0 && j < rows.length - 2
      const col = side < -0.68 ? back : center ? cloth : edge
      g.face(
        [ring[j][i], ring[j][next], ring[j + 1][next], ring[j + 1][i]],
        col,
        center && cloth !== edge ? 2 : 1,
      )
      g.n.splice(
        g.n.length - 12,
        12,
        ...normals[j][i],
        ...normals[j][next],
        ...normals[j + 1][next],
        ...normals[j + 1][i],
      )
    }
  }
  for (const j of [0, ring.length - 1])
    for (let i = 0; i < detail; i++) {
      const next = (i + 1) % detail
      g.face([[x, rows[j][0], rows[j][2]], ring[j][i], ring[j][next]], edge, 1, undefined, [0, j ? 1 : -1, 0])
    }
  return station
}

function bar(g, a, b, w, h, col, tag = 0) {
  const start = new T.Vector3().fromArray(a),
    end = new T.Vector3().fromArray(b)
  const axis = end.clone().sub(start).normalize()
  const u = axis
    .clone()
    .cross(Math.abs(axis.y) < 0.79 ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1))
    .normalize()
    .multiplyScalar(w * 0.5)
  const v = axis
    .clone()
    .cross(u)
    .normalize()
    .multiplyScalar(h * 0.5)
  const corners = (pt) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => pt.clone().addScaledVector(u, i).addScaledVector(v, j).toArray())
  const f = corners(start),
    t = corners(end)
  for (let j = 0; j < 4; j++) g.face([f[j], f[(j + 1) % 4], t[(j + 1) % 4], t[j]], col, tag)
  g.face(f, col, tag)
  g.face(t, col, tag)
}
function stitch(g, a, b, w = 0.003, base = 0x9a9284) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.013))
  const point = (t) => a.map((v, i) => v + (b[i] - v) * t)
  for (let j = 0; j < n; j++) {
    const p = point(j / n),
      q = point((j + 0.63) / n)
    const x = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) ? w : 0
    const y = x ? 0 : w
    g.face([p, q, [q[0] + x, q[1] + y, q[2]], [p[0] + x, p[1] + y, p[2]]], base)
  }
}

// Small radiused trim parts share one geometry in the final draw.
function round(g, x, y, z, w, h, d, color, r = 0.015, tag = 1) {
  const geo = new RoundedBoxGeometry(w, h, d, 1, r),
    normal = geo.attributes.normal.array,
    pos = geo.attributes.position.array
  const a = g.v.length / 3
  for (let i = 0; i < pos.length; i += 3) {
    g.v.push(x + pos[i], y + pos[i + 1], z + pos[i + 2])
    g.n.push(normal[i], normal[i + 1], normal[i + 2])
    g.c.push((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, tag)
    g.u.push(0, 0)
    g.i.push(a + i / 3)
  }
  geo.dispose()
}
const black = 0x15171a,
  graphite = 0x26282c,
  cloth = 0x46474a,
  seat = 0x2a2c30,
  alloy = 0x9b9b9e,
  grey = 0x74736f
function chairs(g, dash, trim) {
  const rests = []
  for (const rear of [false, true])
    for (const s of [-1, 1]) {
      const x = 0.38 * s,
        z = rear ? -1.07 : 0.077
      const width = rear ? 0.348 : 0.289
      round(g, x, 0.325, z + 0.049, width * 1.92, 0.17, 0.48, black, 0.042)
      round(g, x, 0.412, z + 0.058, width * 2, 0.127, 0.535, seat, 0.059)
      round(g, x, 0.463, z + 0.083, width * 1.39, 0.037, 0.438, cloth, 0.016, 2)
      for (const side of [-1, 1]) {
        round(g, x + side * width * 0.836, 0.464, z + 0.061, 0.094, 0.097, 0.47, graphite, 0.045)
        // Inner seat belt receivers sit alongside the cushions.
        if (side === -s) {
          round(g, x + side * 0.269, 0.47, z - 0.038, 0.045, 0.093, 0.076, black, 0.013)
          round(g, x + side * 0.269, 0.518, z - 0.038, 0.029, 0.014, 0.052, 0x9d332c, 0.005)
        }
      }
      const d = rear ? -1.265 : -0.082
      const r = rear ? 1.15 : 1
      const rows = [
        [0.357, 0.247 * r, d + 0.023, 0.058, 0.057],
        [0.42, 0.29 * r, d + 0.009, 0.082, 0.087],
        [0.5, 0.299 * r, d, 0.095, 0.101],
        [0.61, 0.295 * r, d - 0.01, 0.108, 0.097],
        [0.721, 0.283 * r, d - 0.043, 0.092, 0.088],
        [0.81, 0.279 * r, d - 0.065, 0.088, 0.089],
        [0.931, 0.271 * r, d - 0.077, 0.089, 0.081],
        [1.014, 0.248 * r, d - 0.085, 0.078, 0.075],
        [1.055, 0.217 * r, d - 0.087, 0.069, 0.063],
        [1.069, 0.097 * r, d - 0.094, 0.048, 0.045],
      ]
      const at = upholstery(g, x, rows, cloth, seat, graphite)
      for (const sign of [-1, 1]) {
        for (let row = 2; row < 7; row++) {
          const a = at(row, sign * 2),
            b = at(row + 1, sign * 2)
          a[2] += 0.002
          b[2] += 0.002
          stitch(g, a, b, 0.0026)
        }
      }
      if (!rear) {
        // Rear of the front seat with a recessed map pocket and top piping.
        round(g, x, 0.638, -0.23, 0.437, 0.291, 0.055, 0x202226, 0.026)
        round(g, x, 0.706, -0.26, 0.394, 0.166, 0.032, 0x323439, 0.016)
        round(g, x, 0.765, -0.272, 0.386, 0.039, 0.016, black, 0.008)
        stitch(g, [x - 0.181, 0.759, -0.281], [x + 0.181, 0.759, -0.281], 0.0023, 0x6d655d)
        for (const sign of [-1, 1]) {
          for (let j = 4; j < 8; j++) {
            const f = at(j, sign * 12),
              b = at(j + 1, sign * 12)
            f[2] -= 0.003
            b[2] -= 0.003
            stitch(g, f, b, 0.0027, 0x655f5c)
          }
        }
      }
      const rest = new Batch(),
        zRest = rear ? -1.38 : -0.214,
        top = rear ? 1.285 : 1.325
      for (const i of [-1, 1]) {
        rest.cyl(x + 0.079 * i, 1.036, zRest, 0.01, 0.11, 0x83878d, 12, 3)
        rest.cyl(x + 0.079 * i, 1.04, zRest, 0.018, 0.02, black, 10)
      }
      const section = [
        [1.105, 0.099, zRest, 0.049, 0.046],
        [1.118, 0.131, zRest, 0.073, 0.066],
        [1.141, 0.146, zRest, 0.089, 0.078],
        [top - 0.075, 0.145, zRest + 0.002, 0.092, 0.075],
        [top - 0.033, 0.137, zRest - 0.011, 0.078, 0.073],
        [top - 0.012, 0.119, zRest - 0.015, 0.064, 0.054],
        [top, 0.09, zRest - 0.015, 0.041, 0.039],
      ]
      const hp = upholstery(rest, x, section, seat, seat, graphite)
      for (const i of [-1, 1])
        for (let j = 1; j < 5; j++) {
          const p = hp(j, 12 * i),
            q = hp(j + 1, 12 * i)
          p[2] -= 0.002
          q[2] -= 0.002
          stitch(rest, p, q, 0.0026, 0x746e68)
        }
      const m = mesh(dash, rest, trim)
      rests.push([m, rear ? (s < 0 ? 1 : 2) : s < 0 ? 0 : -1])
    }
  round(g, 0, 0.405, -1.032, 0.202, 0.119, 0.548, seat, 0.034)
  round(g, 0, 0.687, -1.313, 0.265, 0.675, 0.156, graphite, 0.065)
  round(g, 0, 0.728, -1.222, 0.24, 0.461, 0.059, black, 0.036)
  round(g, 0, 0.723, -1.218, 0.224, 0.44, 0.068, seat, 0.036)
  round(g, 0, 0.904, -1.183, 0.105, 0.034, 0.018, 0x191a1b, 0.012)
  round(g, 0, 0.479, -0.584, 0.202, 0.14, 0.075, black, 0.024)
  round(g, 0, 0.434, -0.372, 0.249, 0.297, 0.422, graphite, 0.046)
  round(g, 0, 0.578, -0.345, 0.242, 0.077, 0.421, 0x33363a, 0.037)
  round(g, 0, 0.476, -0.624, 0.171, 0.093, 0.022, 0x74777a, 0.009)
  round(g, 0, 0.476, -0.629, 0.16, 0.082, 0.021, black, 0.009)
  for (let i = -2; i < 3; i++) g.box(0, 0.476 + i * 0.014, -0.642, 0.149, 0.004, 0.008, 0x45474a)
  g.box(0, 0.476, -0.644, 0.011, 0.077, 0.01, 0x828487)
  return (seat) => {
    for (const [m, n] of rests) m.visible = seat !== n
  }
}

function doors(g, glass, s) {
  const side = (y, z, off = 0) => [(0.839 - (0.193 * (y - 0.836)) / 0.68 + off) * s, y, z]
  for (const rear of [false, true]) {
    const z = rear ? -0.99 : 0.191,
      d = rear ? 1.04 : 1.25
    round(g, 0.841 * s, 0.56, z, 0.127, 0.626, d, 0x1e1f23, 0.038)
    round(g, 0.817 * s, 0.82, z, 0.139, 0.094, d, graphite, 0.027)
    round(g, 0.799 * s, 0.69, z, 0.101, 0.197, d * 0.94, 0x353438, 0.048, 2)
    round(g, 0.764 * s, 0.598, z, 0.163, 0.078, d * 0.67, 0x191a1d, 0.032)
    round(g, 0.754 * s, 0.623, z, 0.149, 0.036, d * 0.556, 0x454448, 0.017)
    const pullZ = z + d * 0.17
    round(g, 0.743 * s, 0.709, pullZ, 0.03, 0.088, 0.244, black, 0.014)
    round(g, 0.722 * s, 0.712, pullZ, 0.034, 0.025, 0.171, alloy, 0.011, 3)
    round(g, 0.721 * s, 0.586, pullZ, 0.052, 0.124, 0.091, graphite, 0.024)
    round(g, 0.714 * s, 0.645, z, 0.037, 0.018, 0.058, black, 0.007)
    g.box(0.714 * s, 0.655, z, 0.019, 0.0018, 0.005, alloy)
    round(g, 0.764 * s, 0.774, z, 0.015, 0.012, d * 0.908, alloy, 0.005, 3)
    round(g, 0.753 * s, 0.399, z, 0.065, 0.096, d * 0.68, 0x24262a, 0.027)
    round(g, 0.744 * s, 0.442, z, 0.032, 0.014, d * 0.59, black, 0.006)
    // Window seals and trim run all the way along each door.
    g.box(0.816 * s, 0.879, z, 0.047, 0.032, d, black)
    g.box(0.797 * s, 0.867, z, 0.01, 0.009, d * 0.99, 0x52555a)
    bar(g, side(1.47, rear ? -1.43 : -0.487), side(1.47, rear ? -0.487 : 0.413), 0.07, 0.093, 0x212325)
    for (let j = 0; j < Math.floor(d / 0.016) - 8; j++)
      g.box(0.747 * s, 0.794, z - d * 0.5 + 0.057 + 0.016 * j, 0.0019, 0.0019, 0.009, 0x988976)
  }
  // A, B and C pillars. The rear corner thickens into the parcel shelf.
  const bottom = side(0.84, 0.944),
    top = side(1.498, 0.413)
  bar(g, bottom, top, 0.105, 0.065, grey)
  bar(g, side(0.844, 0.898), side(1.494, 0.371), 0.044, 0.031, black)
  const bp0 = side(0.845, -0.447),
    bp1 = side(1.495, -0.419)
  // Recessed jamb between the two independently moulded door cards.
  g.box(0.844 * s, 0.558, -0.452, 0.11, 0.638, 0.098, black)
  bar(g, bp0, bp1, 0.139, 0.09, 0x232529)
  bar(g, side(0.851, -0.447, -0.045), side(1.495, -0.419, -0.045), 0.108, 0.031, 0x514f4e)
  bar(g, side(0.839, -0.452, -0.064), side(1.313, -0.431, -0.066), 0.043, 0.011, black)
  round(g, 0.635 * s, 1.289, -0.433, 0.055, 0.068, 0.083, 0x353638, 0.021)
  round(g, 0.599 * s, 1.287, -0.433, 0.021, 0.021, 0.064, alloy, 0.01, 3)
  // Lap belt lies flat against the post. It never crosses the local camera.
  bar(g, [0.626 * s, 1.28, -0.43], [0.736 * s, 0.82, -0.344], 0.046, 0.007, 0x181b21)
  bar(g, [0.736 * s, 0.82, -0.344], [0.737 * s, 0.378, -0.325], 0.046, 0.007, 0x181b21)
  glass.face([side(0.859, -0.444), side(0.859, 0.929), top, bp1], 0xffffff)
  glass.face([side(0.862, -1.502), side(0.86, -0.452), bp1, side(1.47, -1.315)], 0xffffff)
  bar(g, side(0.868, -1.331), side(1.475, -1.196), 0.028, 0.03, 0x111315)
  bar(g, side(0.838, -1.503), side(1.487, -1.316), 0.105, 0.089, grey)
  bar(g, side(0.855, -1.447), side(1.49, -1.283), 0.049, 0.041, black)
  const edge = [0.722 * s, 0.905, -1.803],
    upper = [0.607 * s, 1.482, -1.429]
  g.face([side(0.822, -1.536), edge, upper, side(1.504, -1.314)], grey)
  g.face([side(1.452, -1.322), upper, [0.595 * s, 1.509, -1.466], [0.657 * s, 1.511, -1.27]], grey)
  g.face([[0.839 * s, 0.225, -1.485], [0.725 * s, 0.227, -1.805], edge, side(0.842, -1.511)], 0x202226)
  g.face(
    [[0.736 * s, 0.922, -1.817], side(0.843, -1.511), [0.611 * s, 0.864, -1.521], [0.611 * s, 0.922, -1.821]],
    graphite,
  )
  bar(g, edge, upper, 0.112, 0.085, 0x5a5a58)
  bar(g, [0.658 * s, 0.95, -1.783], [0.553 * s, 1.476, -1.427], 0.04, 0.036, black)
  // Overhead grab handles, hinges, and upper window surround.
  bar(g, side(1.496, -1.378), side(1.496, 0.406), 0.092, 0.078, grey)
  for (const z of [-0.939, 0.033]) {
    if (s > 0 && z > 0) continue
    for (const j of [-1, 1]) round(g, 0.585 * s, 1.466, z + j * 0.117, 0.084, 0.056, 0.043, grey, 0.018)
    round(g, 0.546 * s, 1.444, z, 0.032, 0.028, 0.25, 0xa4a29c, 0.013)
  }
}

function roof(g, glass) {
  round(g, 0, 1.556, -0.505, 1.39, 0.109, 1.985, 0x8a8782, 0.054, 2)
  round(g, 0, 1.503, 0.448, 1.348, 0.055, 0.077, 0x1a1c20, 0.018)
  for (const s of [-1, 1]) {
    round(g, 0.374 * s, 1.481, 0.287, 0.472, 0.041, 0.235, 0x737370, 0.02)
    round(g, 0.374 * s, 1.466, 0.27, 0.306, 0.029, 0.175, 0x80817f, 0.013)
    round(g, 0.136 * s, 1.47, 0.301, 0.023, 0.054, 0.102, grey, 0.011)
    round(g, 0.339 * s, 1.481, -1.25, 0.102, 0.036, 0.051, grey, 0.013)
  }
  round(g, 0, 1.481, -0.541, 0.215, 0.055, 0.146, 0x585856, 0.027)
  round(g, 0, 1.454, -0.541, 0.158, 0.009, 0.099, 0xb0aca6, 0.004)
  for (let j = 0; j < 9; j++) g.box(0, 1.449, -0.585 + j * 0.011, 0.143, 0.001, 0.002, 0x817f7d)
  round(g, 0, 1.486, 0.297, 0.196, 0.06, 0.265, 0x515254, 0.026)
  for (const s of [-1, 1]) round(g, 0.05 * s, 1.452, 0.258, 0.07, 0.016, 0.088, 0xc1bdb5, 0.008)
  bar(g, [0.023, 1.487, 0.363], [0.023, 1.518, 0.653], 0.069, 0.04, 0x242629)
  // Full-width rear shelf and recessed high-mounted brake light housing.
  g.box(0, 0.235, -1.489, 1.643, 0.102, 0.572, black)
  g.box(0, 0.583, -1.642, 1.491, 0.627, 0.245, black)
  round(g, 0, 0.872, -1.529, 1.56, 0.12, 0.538, graphite, 0.042)
  round(g, 0, 0.947, -1.729, 0.343, 0.067, 0.112, 0x1a1b1e, 0.023)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 12; j++)
      g.box(0.476 * s, 0.934, -1.58 - j * 0.01, 0.179 + 0.002 * Math.min(j, 11 - j), 0.006, 0.004, 0x121418)
  }
  bar(g, [-0.697, 0.928, -1.79], [0.697, 0.928, -1.79], 0.074, 0.04, black)
  bar(g, [-0.654, 1.48, -1.43], [0.654, 1.48, -1.43], 0.088, 0.057, black)
  glass.face(
    [
      [-0.72, 0.907, -1.8],
      [0.72, 0.907, -1.8],
      [0.611, 1.49, -1.424],
      [-0.611, 1.49, -1.424],
    ],
    0xffffff,
    1,
  )
}

export function habitaculo(parent) {
  const trim = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
  })
  const glassMaterial = new T.ShaderMaterial({
    uniforms: u,
    defines: { GLASS: 1 },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    side: T.DoubleSide,
  })
  const g = new Batch(),
    glass = new Batch()
  const occupy = chairs(g, parent, trim)
  for (const s of [-1, 1]) doors(g, glass, s)
  roof(g, glass)
  mesh(parent, g, trim)
  const panes = mesh(parent, glass, glassMaterial)
  panes.renderOrder = 4
  return { occupy }
}
