import { T, scene, mats } from './engine.js'
import { vehicles } from './mobility.js'
import { trees } from './city.js'
import { lengthOf, halfWidth, profile } from './dimensiones.js'

// Spatially batch static triangles just once, retaining the original surface
// normals and positions. Ray queries do not traverse individual window meshes.
const V = () => new T.Vector3()
const a = V(),
  b = V(),
  c = V(),
  point = V(),
  towards = V(),
  localRay = new T.Ray(),
  ray = new T.Ray()
const vehicleBox = new T.Box3()
let surfaces
function prepare() {
  const blocks = []
  const skip = new Set(
    ['shade', 'tree', 'mark', 'windows', 'clouds', 'person', 'mobile', 'flag'].map((k) => mats[k]),
  )
  const tags = new Map(Object.entries(mats).map(([k, v]) => [v, k]))
  for (const mesh of scene.children) {
    if (!mesh.isMesh || mesh.isInstancedMesh || !tags.has(mesh.material) || skip.has(mesh.material)) continue
    const g = mesh.geometry
    if (!g.index || !g.attributes.position) continue
    const pos = g.attributes.position,
      index = g.index.array
    const kind = tags.get(mesh.material)
    if (!mesh.position.equals(zero) || mesh.rotation.x || mesh.rotation.y || mesh.rotation.z) continue
    if (!g.boundingSphere) g.computeBoundingSphere()
    blocks.push({ mesh, sphere: g.boundingSphere, index, pos, kind })
  }
  return blocks
}
// Bound only batches that the ray can actually reach. Avoid scanning the entire
// city on the first click and avoid caching triangles in distant districts.
function ranges({ index, pos }) {
  const bounds = []
  for (let i = 0; i < index.length; i += 192) {
    const box = new T.Box3()
    const end = Math.min(index.length, i + 192)
    for (let j = i; j < end; j++) box.expandByPoint(a.fromBufferAttribute(pos, index[j]))
    bounds.push({ box, i, end })
  }
  return bounds
}
const zero = V()
export function terrain(origin, dir, limit = 195) {
  surfaces ??= prepare()
  ray.set(origin, dir)
  let best = limit,
    kind = '', vehicle = null,
    normal = V()
  function nearer(q) {
    if (!q) return false
    const d = q.distanceTo(origin)
    if (d <= 0.055 || d >= best) return false
    best = d
    return true
  }
  // Analytic footprint for moving traffic, split at the belt line.
  for (const o of vehicles) {
    const dx = origin.x - o.x,
      dz = origin.z - o.z
    if (Math.abs(dx) > best + 7 || Math.abs(dz) > best + 7) continue
    const wide = o.bus || o.special === 'same'
    const h = wide ? (o.bus ? 3.26 : 2.43) : (profile(o.id)?.height ?? 1.485)
    const w = halfWidth(o),
      l = lengthOf(o),
      C = Math.cos(o.a),
      S = Math.sin(o.a)
    localRay.origin.set(dx * C - dz * S, origin.y, dx * S + dz * C)
    localRay.direction.set(dir.x * C - dir.z * S, dir.y, dir.x * S + dir.z * C)
    for (let j = 0; j < (wide ? 1 : 2); j++) {
      vehicleBox.min.set(j ? -w * 0.87 : -w, j ? 0.83 : 0.19, j ? -l * 0.74 : -l)
      vehicleBox.max.set(j ? w * 0.87 : w, wide || j ? h : 0.9, j ? l * 0.43 : l)
      if (!localRay.intersectBox(vehicleBox, point)) continue
      const d = point.distanceTo(localRay.origin)
      if (!(d > 0.05 && d < best)) continue
      best = d
      kind = 'metal'
      vehicle = o
      const m = vehicleBox.min,
        M = vehicleBox.max
      if (Math.abs(point.y - M.y) < 0.001 || Math.abs(point.y - m.y) < 0.001) normal.set(0, 1, 0)
      else if (Math.abs(point.x - M.x) < 0.001 || Math.abs(point.x - m.x) < 0.001) normal.set(C, 0, -S)
      else normal.set(S, 0, C)
    }
  }
  for (const [x, z] of trees) {
    if (Math.abs(origin.x - x) > best + 0.3 || Math.abs(origin.z - z) > best + 0.3) continue
    vehicleBox.min.set(x - 0.18, 0, z - 0.18)
    vehicleBox.max.set(x + 0.18, 4.06, z + 0.18)
    if (nearer(ray.intersectBox(vehicleBox, point))) {
      normal.set(point.x - x, 0.01, point.z - z).normalize()
      kind = 'wood'
    }
  }
  for (const item of surfaces) {
    if (
      !item.mesh.visible ||
      item.sphere.distanceToPoint(origin) > best ||
      !ray.intersectsSphere(item.sphere)
    )
      continue
    item.bounds ??= ranges(item)
    const { pos, index } = item
    for (const range of item.bounds) {
      if (range.box.distanceToPoint(origin) > best || !ray.intersectsBox(range.box)) continue
      for (let j = range.i; j < range.end; j += 3) {
        a.fromBufferAttribute(pos, index[j])
        b.fromBufferAttribute(pos, index[j + 1])
        c.fromBufferAttribute(pos, index[j + 2])
        if (nearer(ray.intersectTriangle(a, b, c, false, point))) {
          T.Triangle.getNormal(a, b, c, normal)
          kind = item.kind
        }
      }
    }
  }
  if (normal.dot(dir) > 0) normal.negate()
  return { dist: best, kind, normal, vehicle: kind==='metal' ? vehicle : null }
}
const tower = new T.Box3(new T.Vector3(-3.38, 0, -3.38), new T.Vector3(3.38, 64, 3.38))
// Enemy visibility checks stay on the plaza. Short line segments only
// need the monument, tree trunks and traffic. The shot itself tests the full world.
export function blocked(from, to) {
  towards.subVectors(to, from)
  const far = towards.length() - 0.14
  if (far <= 0) return false
  ray.origin.copy(from)
  ray.direction.copy(towards.normalize())
  const test = (box) => ray.intersectBox(box, point) && point.distanceTo(ray.origin) < far
  if (test(tower)) return true
  if (Math.min(from.y, to.y) > 3.35) return false
  for (const o of vehicles) {
    if (Math.abs(o.z - from.z) > far + 7 || Math.abs(o.x - from.x) > far + 7) continue
    const l = lengthOf(o),
      w = halfWidth(o),
      s = Math.abs(Math.sin(o.a)),
      c = Math.abs(Math.cos(o.a))
    const x = l * s + w * c,
      z = l * c + w * s
    vehicleBox.min.set(o.x - x, 0.2, o.z - z)
    vehicleBox.max.set(o.x + x, o.bus ? 3.22 : 1.54, o.z + z)
    if (test(vehicleBox)) return true
  }
  return false
}
