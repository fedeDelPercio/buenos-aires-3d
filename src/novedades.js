import { places, $, icon, mapDraw } from './ui.js'
import { barrios } from './extension.js'
import { cafesBrote } from './calle.js'
import { prepararEquipo } from './equipoMapa.js'
import { armerias } from './armerias.js'
import { puntosLanus } from './lanusPlano.js'
import { puntosSur } from './corredorPlano.js'
import { comerciosLanus } from './lanusComercios.js'
import './novedades.css'
const gc =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m6 9 3 3-3 3m6 0h5"/></svg>'
export function actividades(state, subte, comercios, taxi, p) {
  prepararEquipo(state, comercios.destinations, subte.destinations)
  const spot = (d) => [d.name, d.detail, d.x, d.z, d.a, d.pitch || 0]
  const [mc, ...shops] = comercios.destinations.filter(d=>!d.id)
  places[3] = spot(mc)
  const teatro = shops[3]
  if (teatro) places[5] = spot(teatro)
  places.push(spot(taxi.destinations[0]))
  const stations = [...subte.destinations].sort((a, b) => Math.abs(a.x) - Math.abs(b.x))
  places.push(...stations.map(spot), ...shops.filter((d) => d !== teatro).map(spot))
  const firstDistrict = places.length
  places.push(...barrios.map(spot))
  const firstCafe = places.length
  places.push(
    ...cafesBrote().map(([name, x, z]) => ['Café · ' + name, 'Cortado · +1 vida', x, z - 2.25, 0, -0.12]),
  )
  for (const { name, x, z, a } of armerias)
    places.push(['Armería · ' + name, 'Reponer munición con E', x, z + 1.15, a, 0, 'armerias'])
  places.push(...puntosSur)
  const firstLanus = places.length
  places.push(...puntosLanus)
  for(const d of comerciosLanus){
    const fromDoor=comercios.destinations.find(o=>o.id===d.id)
    places.push([...spot(fromDoor||d),'lanus'])
  }
  $('#dest').innerHTML = places
    .map(
      ([name, info], i) =>
        '<button data-to="' +
        i +
        '"><i class="pinNumero">' +
        (i >= firstLanus ? i - firstLanus + 1 : i + 1) +
        '</i><span>' +
        name +
        '<small>' +
        info +
        '</small></span><b>↗</b></button>',
    )
    .join('')
  $('#mapPanel').insertAdjacentHTML(
    'afterbegin',
    '<div id="filtros"><button class="chosen" data-cat="todo">Todos</button><button data-cat="equipo" hidden>Compañeros</button><button data-cat="armerias">Armerías</button><button data-cat="barrios">Barrios</button><button data-cat="viaje">Taxi y subte</button><button data-cat="comer">Comer</button><button data-cat="obra">Teatros</button></div>',
  )
  $('#mapPanel').insertAdjacentHTML(
    'beforeend',
    '<div id="listaEquipo" aria-label="Compañeros" hidden></div>',
  )
  $('#filtros').insertAdjacentHTML(
    'beforeend',
    '<button type="button" id="z-travel">Viajar a Lanús ↗</button>',
  )
  $('#z-travel').onclick = () => {
    if ($('#hud[data-z]')) return
    const i = $('#dest').hasAttribute('data-lanus') ? 0 : firstLanus
    $('#dest [data-to="' + i + '"]').click()
  }
  for (const btn of document.querySelectorAll('[data-cat]'))
    btn.onclick = () => {
      select(btn.dataset.cat)
      mapDraw($('#big'), p, true)
    }
  for (const o of document.querySelectorAll('[data-to]')) {
    const i = Number(o.dataset.to)
    if (places[i][6]) {
      o.dataset.group = places[i][6]
      continue
    }
    o.dataset.group =
      i >= firstCafe
        ? 'cafe'
        : i >= firstDistrict
          ? 'barrios'
          : i >= 8 && i < 9 + stations.length
            ? 'viaje'
            : i === 5 || i >= 12 + stations.length
              ? 'obra'
              : i === 2 || i === 3 || i >= 9 + stations.length
                ? 'comer'
                : 'otro'
  }
  select('todo')
  $('#streetPanel').insertAdjacentHTML(
    'afterbegin',
    '<div class="extra"><button id="toWork">' +
      icon('map') +
      ' Taxi, subte y locales</button><button id="toCode">' +
      gc +
      ' Trucos <kbd>G</kbd></button></div>',
  )
  $('#controls dl').insertAdjacentHTML(
    'afterbegin',
    '<div><dt>Trucos</dt><dd><kbd>G</kbd></dd></div><div><dt>Multijugador</dt><dd><kbd>N</kbd></dd></div>',
  )
  $('#lookSetting').insertAdjacentHTML(
    'afterend',
    '<p>Con <b>M</b> abrí el mapa y elegí un destino de la lista. En una sala, tocá <b>Compañeros</b> para ver dónde está cada uno. Los números del mapa identifican los destinos. En el taxi arrancá el turno con F. Para festejar el Mundial abrí G y escribí <b>muchachos</b>.</p>',
  )
  $('#menu section').insertAdjacentHTML(
    'beforeend',
    `<form hidden id="trucos" autocomplete="off"><label for="clave">Escribí un truco</label><div><input id="clave" placeholder="Código" maxlength="40" autocapitalize="off" spellcheck="false"><button type="submit">Activar</button></div><p role="status" id="codeStatus"></p></form><div id="amigos" hidden></div>`,
  )
  $('#street').insertAdjacentHTML(
    'afterend',
    '<button class="tool" id="online" aria-label="Jugar con amigos (N)" title="Jugar con amigos (N)"><svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3.3"/><path d="M2 20v-2c0-6 12-6 12 0v2M15 5a3.3 3.3 0 0 1 0 6m2 3c3 .2 5 1.8 5 4v2"/></svg></button>',
  )
}
export function mapaBrote(south = false) {
  const active = !!$('#hud[data-z]')
  const changed = south !== $('#dest').hasAttribute('data-lanus')
  if (changed || active !== $('#dest').hasAttribute('data-outbreak')) {
    $('#dest').toggleAttribute('data-outbreak', active)
    $('#dest').toggleAttribute('data-lanus', south)
    $('#z-travel').hidden = active
    $('#z-travel').textContent = south ? 'Volver al Obelisco ↗' : 'Viajar a Lanús ↗'
    $('[data-cat="todo"]').textContent = south ? 'Estación Lanús' : 'Todos'
    for (const tab of document.querySelectorAll('#filtros [data-cat]'))
      if (!['todo', 'equipo'].includes(tab.dataset.cat)) tab.hidden = south
    select(changed ? 'todo' : $('#filtros .chosen')?.dataset.cat || 'todo')
  }
}
function select(key) {
  for (const o of document.querySelectorAll('#filtros [data-cat]')) {
    const active = o.dataset.cat === key
    o.classList.toggle('chosen', active)
    o.setAttribute('aria-pressed', String(active))
  }
  const south = $('#dest').hasAttribute('data-lanus')
  const healing = key === 'comer' && !!$('#hud[data-z]')
  for (const o of document.querySelectorAll('#dest [data-to]')) {
    const cart = o.dataset.group === 'cafe'
    o.hidden =
      south !== (o.dataset.group === 'lanus') ||
      (healing ? !cart && o.dataset.to !== '2' : cart || (key !== 'todo' && o.dataset.group !== key && !(key==='barrios'&&o.dataset.group==='sur')))
    if (o.dataset.to === '2')
      o.querySelector('small').textContent = healing ? 'Porción de muzza · +1 vida' : places[2][1]
  }
  $('#dest').hidden = key === 'equipo'
  $('#listaEquipo').hidden = key !== 'equipo'
  $('#dest').scrollTop = 0
}
export function filtroEquipo(members, street) {
  const tab = $('[data-cat="equipo"]')
  if (!tab) return false
  tab.hidden = !members.length
  if (!tab.classList.contains('chosen')) return false
  if (!members.length) {
    select('todo')
    return false
  }
  const list = $('#listaEquipo')
  while (list.children.length > members.length) list.lastElementChild.remove()
  for (const [i, q] of members.entries()) {
    if (!list.children[i])
      list.insertAdjacentHTML(
        'beforeend',
        '<div><i></i><span><b></b><small></small></span><strong></strong></div>',
      )
    const [symbol, label, distance] = list.children[i].children
    symbol.style.background = q.color
    symbol.textContent = Array.from(q.name)[0].toUpperCase()
    label.firstElementChild.textContent = q.name
    label.lastElementChild.textContent = q.where || street(q.x, q.z)
    distance.textContent =
      q.distance < 1000 ? q.distance + ' m' : (q.distance / 1000).toFixed(1).replace('.', ',') + ' km'
  }
  return true
}
export function marcadores(c, p, big, s, x, z) {
  const route = p.taxiTarget
  if (route) {
    const dx = (route.x - x) * s,
      dz = (route.z - z) * s
    const scale = big ? 1 : Math.min(1, 130 / (Math.hypot(dx, dz) || 1))
    c.save()
    c.beginPath()
    c.moveTo((p.x - x) * s, (p.z - z) * s)
    for (const [X, Z] of route.path || []) c.lineTo((X - x) * s, (Z - z) * s)
    c.lineTo(dx, dz)
    c.strokeStyle = '#171c23'
    c.lineWidth = 10
    c.stroke()
    c.strokeStyle = '#57efe2'
    c.lineWidth = 6
    c.stroke()
    c.beginPath()
    c.arc(dx * scale, dz * scale, 11, 0, Math.PI * 2)
    c.fillStyle = '#34fede'
    c.fill()
    c.lineWidth = 4
    c.strokeStyle = '#132924'
    c.stroke()
    c.restore()
  }
}
