import { Vector3 } from 'three'
import { position as mapPosition } from './equipoMapa.js'
import { enLanus } from './lanusPlano.js'

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

// Work in camera space before dividing by depth. Projecting a point behind
// the camera directly would swap left and right when it crosses the near plane.
export function projectMate(point, camera, width, height) {
  const { x, y, z } = point.applyMatrix4(camera.matrixWorldInverse)
  const halfW = width / 2,
    halfH = height / 2
  const focal = halfH * camera.projectionMatrix.elements[5]
  const sx = x * focal,
    sy = -y * focal
  const ax = halfW - 23,
    ay = halfH - 22
  if (z < -0.01 && Math.abs(sx) <= -z * ax && Math.abs(sy) <= -z * ay) {
    return { x: halfW - sx / z, y: Math.max(49, halfH - sy / z), edge: 'front', angle: 0 }
  }
  // A teammate straight behind is below the view. As the player turns,
  // the arrow follows the lower edge to the side they should turn toward.
  const dx = z >= 0 ? x : sx
  const dy = z >= 0 ? Math.max(0.001, z) : sy
  const vertical = Math.abs(dy) * ax > Math.abs(dx) * ay
  const edge = vertical ? (dy > 0 ? 'bottom' : 'top') : dx < 0 ? 'left' : 'right'
  const angle = Math.atan2(-dx, dy)
  const t = 1 / Math.max(Math.abs(dx) / ax, Math.abs(dy) / ay, 1e-8)
  const inset = Math.min(halfW - 12, width < 600 ? 74 : 148)
  const gap = Math.min(halfH * 0.64, height < 500 ? 99 : 168)
  return {
    edge,
    angle,
    x: vertical ? clamp(halfW + dx * t, inset, width - inset) : dx < 0 ? 18 : width - 18,
    y: vertical
      ? dy < 0
        ? width < 600
          ? 72
          : 82
        : height - (height < 500 ? 58 : 83)
      : clamp(halfH + dy * t, gap, height - gap),
  }
}

function makeTag(container) {
  const el = document.createElement('span')
  el.innerHTML =
    '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M2 3 Q1.5 1.5 3.5 1.5 H20.5 Q22.5 1.5 22 3 L13.3 17.3 Q12 19.4 10.7 17.3 Z" fill="currentColor" stroke="#071521" stroke-width="1.8" stroke-linejoin="round"/></svg><b><i></i><small></small></b>'
  container.append(el)
  return { el, triangle: el.firstChild, label: el.querySelector('i'), range: el.querySelector('small') }
}

export function marcasEquipo(container, camera) {
  const tags = new Map(),
    point = new Vector3()
  function clear() {
    container.replaceChildren()
    tags.clear()
  }
  function draw(p, state) {
    const peers = p.mapFriends || []
    const south = enLanus(mapPosition(p, state.space, state.train).z)
    const width = innerWidth,
      height = innerHeight
    const used = []
    for (const [uid, tag] of tags) {
      if (!peers.some((q) => q.uid === uid)) {
        tag.el.remove()
        tags.delete(uid)
      }
    }
    for (const q of peers) {
      let tag = tags.get(q.uid)
      if (!tag) {
        tag = makeTag(container)
        tags.set(q.uid, tag)
      }
      const { el, triangle, label, range } = tag
      // A car or colectivo has one marker, anchored to its driver.
      const otherRoom = q.space !== state.space
      const down = q.pulse?.out && state.pulse?.z && q.pulse.mission === state.pulse.mission
      const target = otherRoom ? mapPosition(q, q.space, q.train) : q
      el.hidden =
        south !== enLanus(target.z) ||
        !!q.rideId ||
        p.shared?.uid === q.uid ||
        (otherRoom && (state.space !== 'calle' || target === q)) ||
        (!!q.pulse?.out && !down)
      if (el.hidden) continue
      const top = down ? 1.12 : otherRoom ? 2.4 : q.drive ? (q.bus ? 3.65 : 2.15) : q.y + 0.37
      point.set(target.x, top, target.z)
      const d = Math.round(Math.hypot(p.x - target.x, p.z - target.z))
      const mark = projectMate(point, camera, width, height)
      const { edge, angle } = mark
      const side = edge === 'left' || edge === 'right'
      const axis = side ? 'y' : 'x'
      const extent = side ? height : width
      const space = side ? 32 : Math.min(126, (width - 36) / Math.max(peers.length, 2))
      // Assign separate slots along a crowded edge, leaving head markers
      // anchored to the avatars when their names overlap.
      if (edge !== 'front') {
        const pad = side ? 52 : Math.min(76, space / 2 + 8)
        for (let n = 0; n < 16; n++) {
          const at = mark[axis] + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * space
          if (at < pad || at > extent - pad) continue
          if (used.every((o) => o.edge !== edge || Math.abs(o[axis] - at) >= space - 0.1)) {
            mark[axis] = at
            break
          }
        }
      }
      const compact = used.some((o) => Math.abs(o.x - mark.x) < 126 && Math.abs(o.y - mark.y) < 31)
      used.push(mark)
      const passengers = q.drive ? peers.filter((o) => o.rideId === q.uid).length : 0
      const who = (down ? '✚ ' : '') + q.name + (passengers ? ' +' + passengers : '')
      const howFar = d < 7 ? '' : d < 1000 ? d + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km'
      const color = down ? '#ff7065' : q.color
      if (tag.color !== color) el.style.color = tag.color = color
      if (label.textContent !== who) label.textContent = who
      if (range.textContent !== howFar) range.textContent = howFar
      if (el.dataset.edge !== edge) el.dataset.edge = edge
      el.classList.toggle('solo', compact)
      const x = Math.round(mark.x),
        y = Math.round(mark.y)
      if (!side) el.style.setProperty('--slide', clamp(x, 74, width - 74) - x + 'px')
      el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
      triangle.style.transform = 'rotate(' + angle + 'rad)'
    }
  }
  return { draw, clear }
}
