import { alturaLanus } from './lanusPlano.js'
import { T, scene, camera } from './engine.js'
import './avisosHorda.css'

// The host reserves exact positions. Group only the labels, never the rings.
export function avisosDeHorda() {
  const matrix = new T.Matrix4()
  const pos = new T.Vector3()
  const tags = []
  let mesh
  function init() {
    const geometry = new T.PlaneGeometry(2.1, 2.1)
    geometry.rotateX(-Math.PI / 2)
    const material = new T.ShaderMaterial({
      uniforms: { phase: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 at;
        void main() {
          at = uv * 2. - 1.;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform float phase;
        varying vec2 at;
        void main() {
          float d = length(at);
          float width = max(.015, fwidth(d));
          float ring = 1. - smoothstep(.025,.025+width,abs(d-.58));
          float pulse = 1. - smoothstep(.02,.02+width,abs(d-.16-.77*phase));
          float fill = 1. - smoothstep(.4,.6,d);
          gl_FragColor = vec4(1.,.26+.32*ring,.09,.16*fill+.79*ring+.75*pulse*(1.-phase));
        }`,
    })
    mesh = new T.InstancedMesh(geometry, material, 40)
    mesh.frustumCulled = false
    mesh.layers.set(1)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
  }
  function clear() {
    if (mesh) mesh.visible = false
    for (const tag of tags) tag.hidden = true
  }
  function tag() {
    const node = document.createElement('div')
    node.className = 'z-spawn'
    document.getElementById('z-hud').append(node)
    return node
  }
  function update(points, clock, player) {
    if (!points?.length) return clear()
    if (!mesh) init()
    mesh.visible = true
    mesh.count = 0
    mesh.material.uniforms.phase.value = (clock * 1.2) % 1
    camera.updateMatrixWorld()
    const groups = []
    for (const {x,z} of points) {
      if (Math.hypot(x-player.x,z-player.z) > 95) continue
      mesh.setMatrixAt(mesh.count++, matrix.makeTranslation(x, alturaLanus(x,z)+.14, z))
      pos.set(x, alturaLanus(x,z)+2.05, z).project(camera)
      if (pos.z >= 1 || pos.z < -1 || Math.abs(pos.x) > .91 || Math.abs(pos.y) > .86) continue
      const left = (1+pos.x)*innerWidth*.5, top = (1-pos.y)*innerHeight*.5
      const group = groups.find(g=>Math.abs(g.left-left)<113 && Math.abs(g.top-top)<55)
      if (group) group.n++
      else groups.push({left, top, n: 1, dist: Math.round(Math.hypot(x-player.x,z-player.z))})
    }
    mesh.instanceMatrix.needsUpdate = true
    groups.sort((a,b)=>a.dist-b.dist)
    const count = Math.min(5,groups.length)
    for (let i=0;i<count;i++) {
      const {left,top,n,dist} = groups[i]
      const el = tags[i] ??= tag()
      el.hidden = false
      const text = (n > 1 ? n+' zombis' : 'Zombi')+' · '+dist+' m'
      if (el.textContent !== text) el.textContent = text
      el.style.transform = 'translate('+Math.round(left)+'px,'+Math.round(top)+'px) translate(-50%,-100%)'
    }
    for (let i=count;i<tags.length;i++) tags[i].hidden=true
  }
  return { clear, update }
}
