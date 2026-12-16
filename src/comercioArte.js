import { T, PI, Batch, canvasTex, scene } from './engine.js'

// Local metre coordinates. The camera faces +Z at the entrance and the counter.
const vert = `
  attribute vec4 tint;
  varying vec4 C;
  varying vec3 P,N;
  varying vec2 U;
  void main(){
    C=tint;P=position;N=normal;U=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const frag = `
  uniform float nightShow,beat;
  varying vec4 C;
  varying vec3 P,N;
  varying vec2 U;
  float hash(vec2 p){return fract(sin(dot(p,vec2(43.37,91.09)))*43758.434);}
  void main(){
    vec3 n=normalize(N),c=C.rgb;
    float k=C.a;
    float grain=hash(floor((P.xy+P.z*vec2(.68,1.6))*340.))-.5;
    float diffuse=.78+.22*n.y-.07*n.x;
    vec2 cell=mod(P.xz+vec2(1.5,1.),vec2(3.,3.))-1.5;
    float pool=exp(-dot(cell,cell)*.83);
    float ao=.72+.28*smoothstep(0.,.45,P.y);
    if(k==1.){gl_FragColor=vec4(c,1.);return;}
    if(k==2.){ // Marbled polished tiles
      vec2 st=P.xz/.71;
      vec2 uv=abs(fract(st)-.5);
      float d=max(uv.x,uv.y);
      float edge=1.-smoothstep(.488,.5,d);
      c*=.81+.10*hash(floor(st))+.12*edge+.025*sin(46.*P.z+6.*sin(P.x*5.));
      c+=.12*exp(-dot(cell,cell)*7.);
      ao=.91;
    }
    if(k==3.){ // stained timber
      float v=sin(93.*(P.x+P.z)+2.*sin(P.y*4.+P.z)+.6*sin(P.x*16.));
      c*=.94+.053*v+.03*sin((P.x+P.z)*812.+v);
    }
    if(k==4.){ // brushed metal
      c+=vec3(.1,.12,.13)*sin(5.*P.y+P.z*2.+P.x*1.7);
      c+=.055*grain;
    }
    if(k==5.){ // proscenium curtain
      c*=.76+.24*cos(16.*P.x+2.*sin(.7*P.y))+.22*sin(7.*P.x);
    }
    if(k==6.){ // stage
      vec2 d=P.xz-vec2(2.8*sin(.47*beat),15.);
      c+=vec3(.62,.32,.1)*exp(-dot(d,d)*.45);
      d.x+=5.*sin(.62*beat);
      c+=vec3(.08,.27,.66)*exp(-dot(d,d)*.24);
    }
    if(k==7.){ // patterned carpet
      vec2 f=fract((P.xz+.15)*vec2(1.5,1.1))-.5;
      c*=.9+.15*cos(length(f)*18.);
      c+=vec3(.43,.28,.15)*(1.-smoothstep(.008,.02,abs(abs(f.x)+abs(f.y)-.42)));
    }
    c*=ao*diffuse*(.95+.22*pool+.055*sin(1.7*P.z));
    c+=.026*grain;
    if(nightShow>0. && k!=6.)c*=mix(vec3(.43,.44,.51),vec3(1.14,.83,.73),smoothstep(10.,15.,P.z));
    gl_FragColor=vec4(c,1.);
  }`

export const colors = {
  black: 0x191b1e,
  gold: 0xe3b875,
  light: 0xffedc7,
  steel: 0xbfc6c8,
  red: 0xa32227,
  oak: 0xc18d56,
}
export const X = -2200
export const fmt = (n) => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export function surface(w, h, draw) {
  const tex = canvasTex(w, h, (c, W, H) => {
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const text = (s, x, y, size, color, weight = 700, font = 'Arial', max = W * 0.96) => {
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.fillStyle = color
      c.font = weight + ' ' + size + 'px ' + font
      c.fillText(s, x, y, max)
    }
    const circle = (x, y, r, color) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, PI * 2)
      c.fill()
    }
    draw({ c, W, H, rect, text, circle })
  })
  tex.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })
}
export const board = (title, bg, fg = '#fff', size = 61, weight = 700, font = 'Arial') =>
  surface(768, 112, ({ rect, text }) => {
    rect(0, 0, 768, 112, bg)
    text(title, 384, 58, size, fg, weight, font)
  })
export function panel(group, mat, x, y, z, w, h, a = PI) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat)
  m.rotation.y = a
  m.position.set(x, y, z)
  group.add(m)
  return m
}
export function room(show = false) {
  const root = new T.Group()
  root.position.x = X
  root.visible = false
  scene.add(root)
  const g = new Batch(),
    people = [],
    obstacles = []
  const clock = { value: 0 }
  const mat = new T.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: { nightShow: { value: show ? 1 : 0 }, beat: clock },
    side: T.DoubleSide,
  })
  const mesh = (b, parent = root) => {
    const m = new T.Mesh(b.geo(), mat)
    parent.add(m)
    return m
  }
  const box = (x, y, z, w, h, d, c, fx = 0) => g.box(x, y, z, w, h, d, c, 0, fx)
  const block = (x, z, w, d) => obstacles.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2])
  // Soft projected contact along the base of counters, booths and seats.
  function contactShadows() {
    const b = new Batch()
    for (const [x, z, u, v] of obstacles) {
      const l = x - 0.49,
        r = u + 0.49,
        t = z - 0.49,
        d = v + 0.49,
        y = 0.044
      b.face(
        [
          [l, y, t],
          [l, y, d],
          [r, y, d],
          [r, y, t],
        ],
        [r - l, d - t, 0],
        0,
        [0, 0, 0, d - t, r - l, d - t, r - l, 0],
      )
    }
    const shade = new T.ShaderMaterial({
      vertexShader: vert,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      fragmentShader: `varying vec4 C;varying vec2 U;
        void main(){
          vec2 diff=max(max(U-C.xy+.49,.49-U),vec2(0.));
          gl_FragColor=vec4(.044,.027,.028,.49*exp(-19.*dot(diff,diff)));
        }`,
    })
    root.add(new T.Mesh(b.geo(), shade))
  }
  const actor = (id, x, z, a = PI, platform = 0, seat = 0) => {
    const o = { x: X + x, z, a, id, platform, seat, scale: 1, staged: true }
    people.push(o)
    return o
  }
  const sign = (mat, ...args) => panel(root, mat, ...args)
  const exit = board('←   S A L I D A   →', '#007355', '#edfff2', 68)
  const shell = (w, d, h, wall, floor, roof, carpet = false) => {
    box(0, -0.035, d / 2, w, 0.15, d, floor, carpet ? 7 : 2)
    box(0, h, d / 2, w, 0.1, d, roof)
    box(0, h / 2, d, w, h, 0.15, wall)
    box(0, h / 2, 0, w, h, 0.15, wall)
    for (let s of [-1, 1]) {
      box((w / 2) * s, h / 2, d / 2, 0.15, h, d, wall)
      box((w / 2) * s, 0.14, d / 2, 0.23, 0.22, d, 0x302924)
      box(s * 0.713, 1.255, 0.12, 1.38, 2.43, 0.07, 0x21232b)
      box(s * 0.713, 1.58, 0.17, 1.21, 1.59, 0.06, 0x4a565a)
      box(s * 0.713, 1.13, 0.23, 1.28, 0.055, 0.08, 0xb6b1a7, 4)
      box(s * 0.19, 1.22, 0.25, 0.045, 0.57, 0.076, 0xb6b1a7, 4)
    }
    sign(exit, 0, 2.72, 0.14, 1.36, 0.27, 0)
  }
  return {
    g,
    root,
    mat,
    people,
    obstacles,
    clock,
    mesh,
    box,
    block,
    actor,
    sign,
    shell,
    finish() {
      mesh(g)
      contactShadows()
      return this
    },
  }
}

export function arches(c, x, y, w) {
  c.lineWidth = w * 0.082
  c.strokeStyle = '#ffc323'
  c.beginPath()
  for (const u of [-0.226, 0.226]) {
    c.moveTo(x + w * (u - 0.226), y)
    c.bezierCurveTo(
      x + w * (u - 0.22),
      y - w * 1.02,
      x + w * (u + 0.226),
      y - w * 1.02,
      x + w * (u + 0.226),
      y,
    )
  }
  c.stroke()
}

function menu() {
  return surface(1536, 384, ({ W, H, c, rect, circle, text }) => {
    rect(0, 0, W, H, '#101214')
    const bread = c.createLinearGradient(0, 90, 0, 200)
    bread.addColorStop(0, '#ffd584')
    bread.addColorStop(0.69, '#ca651a')
    bread.addColorStop(1, '#f5ba63')
    for (let i = 0; i < 3; i++) {
      let q = i * 512
      c.save()
      c.translate(q, 0)
      rect(7, 0, 498, H, i === 1 ? '#ffc632' : '#f4efe5')
      const x = 273,
        y = 167
      if (i === 0) {
        text('McDonald’s', 256, 302, 42, '#261e1b', 800)
        arches(c, 256, 245, 235)
      } else if (i === 1) {
        c.shadowBlur = 22
        c.shadowColor = '#6131118c'
        c.shadowOffsetY = 10
        rect(x - 140, y + 44, 280, 33, '#dc872e')
        c.shadowBlur = 0
        c.shadowColor = 'transparent'
        rect(x - 144, y + 19, 288, 32, '#642d10')
        for (let j = 0; j < 170; j++)
          circle(
            x - 139 + ((j * 143) % 279),
            y + 22 + ((j * 17) % 25),
            2 + (j % 3),
            ['#874425', '#56220c', '#9f572c'][j % 3],
          )
        rect(x - 145, y + 13, 286, 10, '#ffc836')
        for (let j = 0; j < 39; j++)
          circle(x - 145 + j * 7.3, y + 6 + Math.sin(j) * 4, 12, ['#82a32e', '#b2c53d', '#5a8012'][j % 3])
        rect(x - 135, y - 19, 270, 17, '#c7360c')
        c.fillStyle = bread
        c.beginPath()
        c.moveTo(x - 143, y - 17)
        c.bezierCurveTo(x - 144, y - 138, x + 142, y - 138, x + 145, y - 17)
        c.fill()
        for (let j = 0; j < 77; j++) {
          let u = ((j * 171) % 245) - 123
          c.fillStyle = '#ffe8b0'
          c.beginPath()
          c.ellipse(x + u, y - 87 + u * u * 0.0027 + ((j * 19) % 28), 5, 2.2, j * 0.56, 0, PI * 2)
          c.fill()
        }
        text('Clásica con queso', 256, 302, 43, '#201511', 900)
        text('HAMBURGUESA   /   $5.500', 256, 352, 25, '#531d0a')
      } else {
        text('McCafé', 256, 81, 81, '#412018', 'italic 800', 'Georgia')
        rect(198, 138, 116, 144, '#432519')
        rect(191, 130, 130, 19, '#151110')
        arches(c, 256, 235, 65)
        text('BUENOS AIRES', 256, 331, 26, '#4e311c')
      }
      c.restore()
    }
  })
}
export function restaurant() {
  const r = room(),
    { g, box, block, actor, sign, shell } = r
  const { black, gold, light, steel, red, oak } = colors
  shell(13, 11, 3.82, 0xc8bba8, 0x8d8a83, 0x292729)
  for (let i = -6; i <= 6; i++) {
    box(i, 3.65, 5.5, 0.052, 0.2, 10.9, black)
    for (const z of [2, 5, 8]) g.cyl(i, 3.6, z, 0.087, 0.048, light, 14, 1)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 48; i++) box(s * 6.35, 1.9, 0.18 + i * 0.192, 0.14, 3.7, 0.097, oak, 3)
    for (const z of [2.05, 4.8, 7.55]) {
      const x = s * 4.94
      box(x, 0.84, z, 2.45, 0.081, 0.79, 0xd5aa77, 3)
      box(x, 0.806, z, 2.38, 0.043, 0.77, black)
      block(x, z, 2.68, 2.38)
      for (const k of [-1, 1]) {
        g.cyl(x + k * 0.82, 0.035, z, 0.065, 0.77, black, 12)
        box(x, 0.33, z + k * 0.97, 2.44, 0.59, 0.51, 0x573620)
        box(x, 0.565, z + k * 0.97, 2.45, 0.17, 0.58, red)
        box(x, 0.91, z + k * 1.19, 2.48, 0.83, 0.14, red)
        for (let j = -4; j <= 4; j++) box(x + j * 0.26, 0.931, z + k * 1.106, 0.021, 0.69, 0.018, 0x751922)
      }
      for (const u of [-0.4, 0.43]) {
        if ((s < 0 && z < 3 && u > 0) || (z > 7 && u < 0)) continue
        const k = u < 0 ? 1 : -1
        const o = actor(
          ((Math.round(z * 3) + s * 2 + k + 8) % 15) + 1,
          x + u,
          z + 0.95 * k,
          k > 0 ? PI : 0,
          0.13,
          1,
        )
        o.right = [-0.19, 1.04, 0.36]
        g.cyl(x + u, 0.886, z + 0.19 * k, 0.064, 0.181, 0xfff1dc, 16, 0, 0.082)
        g.cyl(x + u, 1.065, z + 0.19 * k, 0.088, 0.018, black)
        g.cyl(x + u, 1.07, z + 0.19 * k, 0.008, 0.105, red)
        box(x + u, 0.89, z, 0.4, 0.02, 0.24, 0x282220)
      }
      g.cyl(x, 2.69, z, 0.011, 0.99, black)
      g.cyl(x, 2.44, z, 0.345, 0.28, 0x432925, 22, 0, 0.1)
      g.cyl(x, 2.438, z, 0.31, 0.021, light, 20, 1)
    }
  }
  for (let j = 0; j < 40; j++)
    box(-3.54 + j * 0.178, 0.489, 7.03, 0.172, 0.91, 0.875, j % 4 === 0 ? 0xb88654 : oak, 3)
  box(0, 1, 7, 7.29, 0.121, 0.98, black)
  box(0, 0.92, 6.559, 7.13, 0.028, 0.025, 0xffd680, 1)
  block(0, 8.74, 7.4, 4.45)
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.593
    box(x, 1.27, 10.74, 0.572, 2.54, 0.39, steel, 4)
    box(x, 1.73, 10.49, 0.52, 0.66, 0.061, black)
    box(x, 1.72, 10.443, 0.47, 0.49, 0.019, i % 2 ? 0x5d5146 : 0x97673f)
    box(x, 1.27, 10.46, 0.038, 0.17, 0.08, black)
    box(x, 1.97, 10.42, 0.422, 0.04, 0.07, light, 1)
  }
  box(0, 2.86, 8.34, 7.9, 1.36, 0.27, black)
  sign(menu(), 0, 2.87, 8.19, 7.68, 1.23)
  const touch = surface(320, 624, ({ c, rect, text }) => {
    rect(0, 0, 320, 624, '#fff8ee')
    rect(0, 0, 320, 240, '#ffc130')
    text('¡Hola!', 160, 120, 81, '#281c16')
    arches(c, 160, 438, 150)
    text('PEDÍ EN CAJA', 160, 546, 32, '#282018')
  })
  for (const s of [-1, 1]) {
    box(s * 2.5, 0.77, 2.7, 0.107, 1.43, 0.135, steel, 4)
    box(s * 2.5, 0.069, 2.7, 0.74, 0.075, 0.52, black)
    box(s * 2.5, 1.46, 2.7, 0.74, 1.54, 0.14, black)
    sign(touch, s * 2.5, 1.52, 2.62, 0.63, 1.24)
    box(s * 2.5, 1, 2.49, 0.21, 0.17, 0.21, 0x302925)
    block(s * 2.5, 2.7, 0.78, 0.504)
    for (const x of [1.25, 2.85]) {
      box(x * s, 1.16, 6.98, 0.077, 0.21, 0.088, black)
      box(x * s, 1.36, 6.98, 0.476, 0.291, 0.093, black)
      box(x * s, 1.36, 6.928, 0.422, 0.247, 0.012, 0x43525f)
      box(x * s, 1.32, 6.92, 0.235, 0.011, 0.009, 0xffd633, 1)
    }
  }
  const arch = surface(512, 512, ({ c, rect }) => {
    rect(0, 0, 512, 512, '#c21c14')
    arches(c, 256, 420, 390)
  })
  sign(arch, -4.9, 2.32, 10.82, 2.2, 2.2)
  sign(arch, 4.9, 2.32, 10.82, 2.2, 2.2)
  const vendor = actor(1, -0.23, 7.69)
  const assistant = actor(12, 2.1, 8.12, 0.56)
  assistant.left = [0.28, 1.02, 0.37]
  actor(5, -2.97, 5.87, 0)
  block(-2.97, 5.87, 0.51, 0.49)
  actor(4, 3.18, 3.44, 0.45)
  block(3.18, 3.44, 0.51, 0.49)
  r.vendors = [vendor]
  r.end = 10.56
  r.width = 6.08
  return r.finish()
}

function wrappers(start) {
  const brands = [
    ['Felfort', '#bf272f'],
    ['COFLER', '#573121'],
    ['TURRÓN', '#293e84'],
    ['ALFAJOR', '#9c6534'],
    ['MOGUL', '#a8b633'],
    ['CHOCOLATE', '#52222d'],
    ['Malvavisco', '#d36d97'],
    ['BON O BON', '#e09912'],
    ['MENTA', '#158278'],
    ['CARAMELOS', '#9f2e66'],
  ]
  return surface(1024, 768, ({ rect, text, c, circle }) => {
    rect(0, 0, 1024, 768, '#211b17')
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 8; x++) {
        let [name, color] = brands[(Math.floor(x / 2) + y * 7 + start) % brands.length]
        let u = x * 128,
          v = y * 128
        c.save()
        c.translate(u + 64, v + 69)
        c.rotate(0.03 * Math.sin(y * 5 + x * 3))
        rect(-60, -43, 120, 75, color)
        rect(-59, -43, 118, 4, '#ffffff36')
        let grad = c.createLinearGradient(-60, 0, 60, 0)
        grad.addColorStop(0, '#00000070')
        grad.addColorStop(0.2, '#fff9cd59')
        grad.addColorStop(0.39, '#ffedd500')
        grad.addColorStop(0.85, '#ecd1b23e')
        grad.addColorStop(1, '#170c0c99')
        rect(-60, -43, 120, 75, grad)
        circle(40, 17, 14, '#44221c')
        circle(40, 15, 12, '#7e4c31')
        text(name, 0, -14, 21, '#ffffff', 'italic 900', 'Arial', 106)
        rect(-50, 7, 69, 3, '#ffffff80')
        rect(-50, 14, 38, 2, '#ffffff80')
        c.restore()
      }
      rect(0, y * 128 + 102, 1024, 24, '#857270')
      rect(0, y * 128 + 102, 1024, 3, '#d4c6bf')
      rect(0, y * 128 + 123, 1024, 6, '#130f14')
      for (let n = 0; n < 4; n++) {
        rect(n * 256 + 90, y * 128 + 104, 76, 18, '#ffdf50')
        text('$ ' + (650 + (5 * n + y) * 50), n * 256 + 128, y * 128 + 114, 16, '#191615')
      }
    }
  })
}
export function kiosk() {
  const r = room(),
    { g, actor, sign, box, block, shell } = r
  shell(6.28, 7.6, 3.29, 0xcec6aa, 0xcaafa0, 0xd8d4c5)
  const { black, steel } = colors
  for (let z of [1.1, 2.61, 4.2, 6.1]) {
    box(0, 3.14, z, 2.31, 0.068, 0.41, steel, 4)
    box(0, 3.092, z, 2.23, 0.033, 0.315, 0xfff9e7, 1)
  }
  let w = wrappers(0),
    w2 = wrappers(4)
  box(0, 0.53, 4.64, 5.47, 0.96, 0.72, black)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const z = 1.23 + j * 2.1
      box(s * 2.822, 1.24, z, 0.4, 2.4, 2.1, black)
      sign(j ? w : w2, s * 2.6, 1.43, z, 2.06, 1.852, (-PI / 2) * s)
      for (let k = 0; k < 7; k++) box(s * 2.53, 0.505 + k * 0.309, z, 0.23, 0.025, 2.063, steel, 4)
      block(s * 2.62, z, 0.39, 2.1)
    }
    box(s * 1.29, 0.548, 4.26, 2.53, 0.836, 0.031, steel)
    sign(w2, 1.29 * s, 0.54, 4.24, 2.47, 0.798)
    box(s * 1.29, 1.056, 4.64, 2.64, 0.091, 0.875, 0x494b52, 4)
    box(s * 2.46, 1.36, 4.47, 0.071, 0.52, 0.089, black)
    box(s * 2.46, 1.57, 4.47, 0.59, 0.34, 0.081, black)
    box(s * 2.46, 1.57, 4.42, 0.54, 0.28, 0.021, 0x637888)
    box(s * 2.46, 1.65, 4.4, 0.37, 0.021, 0.02, 0xc2ffd7, 1)
  }
  block(0, 6.19, 6.4, 3.95)
  const cold = board('¡BIEN FRÍAS!', '#ba111b', '#ffffff', 84, 'italic bold', 'Georgia')
  const stocks = [0x9c241c, 0x991d17, 0x135399, 0x238244, 0xf8b128, 0xb1cbe6]
  for (let k = 0; k < 3; k++) {
    let x = -2.17 + k * 1.02
    box(x, 1.34, 7.15, 0.977, 2.57, 0.61, 0x121820)
    sign(cold, x, 2.4, 6.764, 0.93, 0.26)
    for (let s of [-1, 1]) {
      box(x + s * 0.46, 1.25, 6.69, 0.061, 2, 0.24, 0x393b40)
      box(x + s * 0.427, 1.26, 6.575, 0.016, 2.01, 0.022, 0xb6eeff, 1)
    }
    for (let j = 0; j < 6; j++) {
      const y = 0.258 + j * 0.326
      box(x, y, 6.711, 0.87, 0.034, 0.24, steel, 4)
      for (let i = 0; i < 6; i++) {
        const X = x - 0.34 + 0.136 * i,
          color = stocks[(k * 3 + j) % 6]
        g.cyl(X, y + 0.016, 6.667, 0.052, 0.192, j > 0 ? 0x382025 : 0x73a9cd, 12)
        g.cyl(X, y + 0.05, 6.667, 0.053, 0.12, color, 12)
        g.cyl(X, y + 0.101, 6.667, 0.054, 0.014, 0xf9eee1, 12)
        g.cyl(X, y + 0.207, 6.667, 0.052, 0.038, color, 12, 0, 0.025)
        g.cyl(X, y + 0.245, 6.667, 0.026, 0.037, color, 10)
      }
    }
  }
  sign(w, 1.39, 1.66, 7.41, 2.7, 1.86)
  for (let j = 0; j < 7; j++) box(1.39, 0.726 + j * 0.31, 7.31, 2.7, 0.026, 0.29, 0x424245)
  box(0, 2.68, 5.74, 5.64, 0.64, 0.21, black)
  sign(board('ALFAJOR   ·   $1.500', '#492517', '#ffd88b', 74), 1.3, 2.68, 5.623, 2.59, 0.43)
  sign(board('LATA   ·   $1.800', '#ac2018', '#ffffff', 74), -1.3, 2.68, 5.623, 2.59, 0.43)
  sign(board('KIOSCO   /   24 HORAS', '#153284', '#ffc827', 77), 0, 2.99, 5.64, 2.13, 0.245)
  r.vendors = [actor(5, 0.276, 5.29), actor(6, -1.51, 5.29)]
  r.width = 2.75
  r.end = 7.2
  return r.finish()
}
