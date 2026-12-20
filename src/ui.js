import { salud } from './desgaste.js'
import { agenda } from './calle.js'
import { map, closest } from './city.js'
import { barrios, LIM_X, LIM_Z, zona } from './extension.js'
import { corredor, puntosSur, terminalConstitucion } from './corredorPlano.js'
import { PI, TAU, clamp } from './engine.js'
import { models, vehicles } from './traffic.js'
import './style.css'
import { marcadores, filtroEquipo, mapaBrote } from './novedades.js'
import { equipoEnMapa, encuadreEquipo, dibujarEquipo } from './equipoMapa.js'
import { baseLanus, cruces, enLanus, lateral, limitesLanus, nombreLanus, puntosLanus, tramo, via } from './lanusPlano.js'
import { lanusMapa as lanus } from './lanusMapa.js'
export const $ = (s) => document.querySelector(s)
export const places = [
  ['Plaza de la República', 'Obelisco y jardín BA', 9, -81, -0.099, 0.312],
  ['Mirador Obelisco', 'Acceso oeste · 8 escalones', -7.2, 0.1, PI / 2, 0.12],
  ['Pizzería Güerrín', 'Av. Corrientes 1368', -402, 5.74, 0, 0.115],
  ['McDonald’s', 'Corrientes y Carlos Pellegrini', 64, 8.32, 0.99, 0.194],
  ['Av. 9 de Julio', 'Autos junto al cordón', 30.73, 151.18, -2.26, -0.22],
  ['Calle Corrientes', 'Teatros y marquesinas', -254, 8.21, PI / 2 + 0.075, 0.075],
  ['Metrobús Obelisco Sur', 'Andén · 9 de Julio', -4.16, 171.45, 0, -0.038],
  ['Colectivo 100', 'Viajar o manejar', -6.7, 190, 0, 0],
]
const icons = {
  calle:
    '<circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M7.4 7.4a6.5 6.5 0 0 0 0 9.2M16.6 7.4a6.5 6.5 0 0 1 0 9.2M4.7 4.7a10.3 10.3 0 0 0 0 14.6M19.3 4.7a10.3 10.3 0 0 1 0 14.6"/>',
  cam: '<path d="M3 7h4l1.8-3h6.4L17 7h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  pin: '<path d="M19 10c0 5-7 12-7 12s-7-7-7-12a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.35"/>',
  car: '<path d="M3 11 5.5 5h13l2.5 6M2 18v-5l1-2h18l1 2v5H2Zm3 0v2m14-2v2M6 14h2m8 0h2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  rain: '<path d="M7 15H6a4 4 0 0 1 0-8 6 6 0 0 1 11-1 5 5 0 0 1 1 10M10 14l-2 6m7-6-2 6"/>',
  moon: '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',
  map: '<path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3V5Zm7-3v17m6-14v17"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6"/>',
  help: '<circle cx="12" cy="12" r="9.2"/><path d="M9 9a3 3 0 1 1 5 2c-1.7 1-2 1.6-2 3m0 3v.1"/>',
  full: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  walk: '<circle cx="13" cy="4" r="1.7"/><path d="m7 13 1-4 4-2 3 4 4 1m-7-5-2 7 4 2 1 5M5 21l4-4 1-3"/>',
}
export const icon = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[k] + '</svg>'
const btn = (id, ic, title) =>
  '<button class="tool" id="' +
  id +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(ic) +
  '</button>'
export function initUI() {
  document.body.insertAdjacentHTML(
    'beforeend',
    `
 <div id="hud">
 <div class="loc"><div class="mark">${icon('pin')}</div><div><span id="zone">SAN NICOLÁS  /  BUENOS AIRES</span><strong id="where">Plaza de la República</strong></div></div>
 <div class="tools"><button id="street" title="En la calle (J)" aria-label="En la calle (J)">${icon('calle')}<span>Eventos</span><kbd>J</kbd></button><button id="clock" title="Hora y clima (T)"></button>${btn('sound', 'mute', 'Activar o silenciar audio')}${btn('full', 'full', 'Pantalla completa')}${btn('help', 'help', 'Controles (H)')}</div>
 <button id="radar" aria-label="Abrir mapa (M)"><canvas id="mini" width="310" height="310"></canvas><span>M</span></button>
 <div id="guide"></div>
 <div id="mode">${btn('cam', 'cam', 'Cambiar cámara (C)')}<div id="speed"></div></div>
 <button id="interact"></button>
 <button id="consume" hidden><svg width="18" height="21" viewBox="0 0 18 22" fill="none" stroke="currentColor" stroke-width="1.65"><rect x="2" y="1" width="14" height="20" rx="7"/><path d="M9 1V10H2M9 10H16"/><path fill="currentColor" d="M8 2Q3 2 3 9H8Z"/></svg><span></span></button>
 <div id="notice"></div>
 <div id="linea" hidden role="status"></div>
 <button id="eventUse" hidden><kbd>F</kbd><span></span></button>
 <div id="touch"><div id="pad"><i></i></div><button id="touchRun">⇧</button></div>
 </div>
 <div id="menu" hidden>
 <section><div class="head"><h2></h2>${btn('close', 'close', 'Cerrar')}</div>
 <div id="mapPanel" hidden><canvas width="760" height="680" id="big" aria-label="Mapa de la ciudad"></canvas><div id="dest"></div></div>
 <div id="streetPanel" hidden>
  <p>Encontrá escenas al recorrer la ciudad o elegí una para verla ahora. Acercate y usá <kbd>F</kbd> cuando aparezca una acción.</p>
  <div id="escenas">${agenda.map(([k, title, area], i) => '<button data-scene="' + k + '"><b>' + icon(i < 2 || ['agua','aguante-lanu','alto-guiso'].includes(k) ? 'calle' : ['fiat', 'taxi', 'same', 'ayuda', 'limpia', 'trapito'].includes(k) ? 'car' : 'pin') + '</b><span>' + title + '<small>' + area + '</small></span><em>↗</em></button>').join('')}</div>
 </div>
 <div id="controls" hidden>
 <div class="gameIdentity">
   ${document.querySelector('#loading .bagame')?.outerHTML || ''}
   ${window.bagameTrailer ? '<a href="/trailer" target="_blank" rel="noopener">Ver tráiler ↗</a>' : ''}
 </div>
 <div id="lookSetting">
   <label for="sensitivity">Sensibilidad de cámara</label>
   <output id="sensitivityValue" for="sensitivity">100 %</output>
   <input id="sensitivity" type="range" min="20" max="250" step="5" value="100">
   <button id="resetLook" type="button" title="Volver al 100 %">Restablecer</button>
 </div>
 <p>Hacé clic en la calle para capturar el mouse. Usá Esc para soltarlo. También podés arrastrar para mirar.</p>
 <dl>${['W A S D|Caminar o manejar', 'Shift|Correr', 'E|Subir, manejar o bajar', 'C|Cambiar cámara', 'Espacio|Saltar a pie o frenar en auto', 'E|Interactuar o usar el ascensor', 'J|Eventos en la calle', 'F|Participar en un evento', 'Clic|Comer o tomar lo que tenés en la mano', 'M|Mapa y traslados', 'T|Hora y clima', 'R|Alternar lluvia', 'L|Cambiar momento del día', 'B|Bocina o timbre', 'P|Pausa', 'H|Controles', 'X|Ocultar interfaz'].map((l) => '<div><dt>' + l.split('|')[1] + '</dt><dd><kbd>' + l.split('|')[0] + '</kbd></dd></div>').join('')}</dl>
 <p>Acercate a un auto para que frene. Con E subís y, cuando estés detenido, bajás. En el mapa elegí Av. 9 de Julio para encontrar autos o Colectivo 100 para viajar. Caminá por el pasillo o pulsá E adelante para manejar. Tocá el timbre con B y bajá en una puerta con E. Entrá caminando por el oeste del Obelisco. Usá E dentro del ascensor y W en la escalera caracol. En Güerrín entrá y pedí una porción con E. Para pedir un cortado elegí Café al paso en Eventos y usá F. Con la compra en la mano, hacé clic o tocá el botón para consumirla.</p>
 <small>Datos de GCBA · Tejido urbano (2021) y © colaboradores de OpenStreetMap (ODbL). Texturas de Poly Haven y recreaciones digitales. El tránsito y el clima inicial son simulados. El modo sincronizado consulta Open-Meteo.</small>
 </div>
 <div id="climate" hidden><div class="line"><label for="hour">Hora local simulada</label><strong id="stamp"></strong></div><input id="hour" type="range" min="0" max="23.99" step=".0166667"><div class="choices"><button data-hour="8.5">Mañana</button><button data-hour="14">Día</button><button data-hour="18.9">Atardecer</button><button data-hour="22">Noche</button></div>
 <label class="line">Ciclo día y noche <input type="checkbox" id="autoTime" checked></label>
 <div class="line">Clima</div><div class="choices"><button data-sky="0">Despejado</button><button data-sky="1">Lluvia</button><button data-sky="2">Variable</button></div>
 <div class="choices live"><button id="live">Sincronizar con Buenos Aires</button><button id="roomWeather" hidden>Volver al clima de la sala</button></div>
 <small id="forecast">Hora y clima actuales de Open-Meteo · Requiere conexión</small>
 <label class="line">Calidad gráfica<select id="quality"><option value="auto">Adaptable</option><option value="1">Alta</option><option value=".74">Media</option><option value=".55">Rápida</option></select></label>
 </div>
 </section></div>`,
  )
}
let chart, oldLoc, oldZone, oldTime, oldAction, oldAudio, oldMode, timer
const chartRadius = Math.max(LIM_X, LIM_Z) + 130
let southChart
const lanusChart = {
  x: limitesLanus.minX-35, z: limitesLanus.minZ-35,
  w: limitesLanus.maxX-limitesLanus.minX+70, h: limitesLanus.maxZ-limitesLanus.minZ+70,
}
// A separate cached chart avoids allocating a texture for the unused space
// between the two districts. Source parcels and streets are station-relative.
function stationChart() {
  const canvas = document.createElement('canvas')
  canvas.width = lanusChart.w
  canvas.height = lanusChart.h
  const c = canvas.getContext('2d')
  c.translate(-lanusChart.x, -lanusChart.z)
  c.fillStyle = '#1b232a'
  c.fillRect(lanusChart.x,lanusChart.z,lanusChart.w,lanusChart.h)
  c.beginPath()
  c.rect(limitesLanus.minX, limitesLanus.minZ, limitesLanus.maxX-limitesLanus.minX, limitesLanus.maxZ-limitesLanus.minZ)
  c.clip()
  for(const [poly,h] of map.buildings){
    if(!enLanus(poly[0][1]))continue
    c.beginPath()
    for (const [x, z] of poly) c.lineTo(x, z)
    c.fillStyle = h > 15 ? '#394650' : '#303c45'
    c.fill()
  }
  function line(a, b, color, width) {
    c.beginPath()
    c.moveTo(...a)
    c.lineTo(...b)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  c.lineCap = 'round'
  for (const [name, [x, z], [X, Z], width, ped] of lanus.roads) {
    const major = /Yrigoyen|9 de Julio|25 de Mayo|Quindimil|Carlos Casares/.test(name)
    line(
      [x, baseLanus + z],
      [X, baseLanus + Z],
      ped ? '#82a68f' : major ? '#d5ba78' : '#84949e',
      width * (ped ? 0.4 : major ? 0.74 : 0.48),
    )
  }
  c.lineCap = 'butt'
  // Bus bays on the west side of the station.
  c.fillStyle = '#294754'
  c.fillRect(-83, baseLanus - 66, 17, 147)
  for (const x of [-80, -69]) {
    line([x, baseLanus - 65], [x, baseLanus + 80], '#8bb8c9', 2)
    for (let t = -62; t < 79; t += 12)
      line([x, baseLanus + t], [x + (x === -80 ? 4 : -4), baseLanus + t + 3], '#b7d5e2', 1.2)
  }
  // Draw the rail corridor in track coordinates, including both crossings.
  line(via(0, -300), via(0, 300), '#121c25', 30)
  for (const d of [-8, 8]) {
    c.setLineDash([1.2, 3.6])
    line(via(d, -300), via(d, 300), '#596675', 7)
    c.setLineDash([])
    for (const k of [-1.8, 1.8]) line(via(d + k, -300), via(d + k, 300), '#abb3b7', 0.9)
  }
  line(via(0, -92), via(0, 87), '#64788a', 6.5)
  for (const { t, width, rise } of cruces) {
    line(via(-30, t), via(30, t), '#111d25', width + 3)
    if (rise < 0) c.setLineDash([4, 2])
    line(via(-30, t), via(30, t), rise < 0 ? '#79d7d7' : '#f7cc87', width)
    c.setLineDash([])
  }
  return canvas
}
function streetName(x, z) {
  const landmark = enLanus(z) ? nombreLanus(x, z) : barrios.find((b) => b.contains(x, z))?.name
  return landmark || closest(x, z).road?.name || 'En la calle'
}
export function baseMap() {
  chart = document.createElement('canvas')
  chart.width = chartRadius * 2
  chart.height = chartRadius + corredor.south + 110
  let c = chart.getContext('2d')
  c.translate(chartRadius, chartRadius)
  c.fillStyle = '#1b232a'
  c.fillRect(-LIM_X, -LIM_Z, LIM_X * 2, LIM_Z * 2)
  c.fillRect(corredor.west,LIM_Z,corredor.east-corredor.west,corredor.south-LIM_Z)
  for (let [p, h] of map.buildings) {
    c.beginPath()
    for (let [x, z] of p) c.lineTo(x, z)
    c.closePath()
    c.fillStyle = h > 25 ? '#374149' : '#303b43'
    c.fill()
  }
  for (let [name, p, t, l] of map.streets) {
    c.beginPath()
    for (let [x, z] of p) c.lineTo(x, z)
    c.strokeStyle =
      t === 'trunk' || name === 'Avenida Corrientes'
        ? '#dcc174'
        : name.includes('Metro')
          ? '#809da3'
          : '#909ea6'
    c.lineWidth = t === 'trunk' ? 8 : t === 'secondary' ? 6 : 3
    c.lineJoin = 'round'
    c.stroke()
  }
  for (let [t, p] of map.areas)
    if (/garden|park|grass|square|station/.test(t)) {
      c.fillStyle = t==='station'?'#596a73':t==='square'?'#475259':'#4a775f'
      c.beginPath()
      for (let [x, z] of p) c.lineTo(x, z)
      c.fill()
    }
  for (const line of map.walks) {
    c.beginPath()
    for (const [x, z] of line) c.lineTo(x, z)
    c.lineWidth = 1.9
    c.strokeStyle = '#87a38c'
    c.stroke()
  }
}
export function mapDraw(canvas, p, big = false) {
  const { me, members } = equipoEnMapa(p)
  const south = enLanus(me.z)
  if (big) mapaBrote(south)
  const team = big && filtroEquipo(members, streetName)
  const beyond = (q) => Math.abs(q.x) > 570 || Math.abs(q.z) > 509
  const expanded =
    big &&
    !south &&
    (beyond(me) ||
      members.some(beyond) ||
      $('#filtros .chosen:is([data-cat="todo"], [data-cat="armerias"])') ||
      $('[data-cat="barrios"].chosen') ||
      ($('#dest[data-outbreak]') && $('[data-cat="comer"].chosen')))
  const c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  const { x, z, s } = team
    ? encuadreEquipo(me, members, w, h)
    : big
      ? south
        ? { x: lanusChart.x+lanusChart.w/2, z: lanusChart.z+lanusChart.h/2, s: Math.min((w-22)/lanusChart.w,(h-28)/lanusChart.h) }
        : { x: 0, z: expanded ? (corredor.south-LIM_Z)/2 : 0, s: expanded ? Math.min((w/2-24)/LIM_X,(h-58)/(corredor.south+LIM_Z)) : 0.61 }
      : { x: me.x, z: me.z, s: south ? 2.05 : 1.35 }
  c.save()
  c.translate(w / 2, h / 2)
  c.fillStyle = '#16212a'
  c.fillRect(-w, -h, 2 * w, 2 * h)
  if (south) {
    southChart ??= stationChart()
    c.drawImage(southChart,(lanusChart.x-x)*s,(lanusChart.z-z)*s,lanusChart.w*s,lanusChart.h*s)
  } else c.drawImage(chart, -(chartRadius + x) * s, -(chartRadius + z) * s, chart.width * s, chart.height * s)
  const write = (word, X, Z, rot = 0, district = false) => {
    c.save()
    c.translate((X - x) * s, (Z - z) * s)
    c.rotate(rot)
    c.fillStyle = district ? '#c2eed2' : '#fefdf4'
    c.shadowColor = '#02060b'
    c.shadowBlur = 6
    c.textAlign = 'center'
    c.font = expanded ? (district ? '800 15px Inter' : '600 13px Inter') : '600 16px Inter'
    c.fillText(word, 0, 0)
    c.restore()
  }
  if (south) {
    if (big) {
      write('LANÚS OESTE', -168, baseLanus - 104, 0, true)
      write('LANÚS ESTE', 121, baseLanus - 91, 0, true)
      write('AV. H. YRIGOYEN', -119, baseLanus + 9, -1.602)
      write('AV. 25 DE MAYO', -170, baseLanus + 72, 0.09)
      write('AV. 9 DE JULIO', 132, baseLanus + 122, 0.72)
      write('ITUZAINGÓ', 157, baseLanus - 9, 0.72)
      write('LÍNEA ROCA', ...via(0, -155), -1.287)
    } else if (Math.abs(lateral(me.x, me.z)) > 21) {
      write('Roca', ...via(0, tramo(x, z)), -1.287)
    }
  } else if (big) {
    write('AV. CORRIENTES', 356, expanded ? -140 : -24)
    write('9 DE JULIO', -59, expanded ? -478 : 364, -PI / 2)
    if (!expanded) {
      write('LAVALLE', -381, -156)
      write('SARMIENTO', -371, 121)
      write('TUCUMÁN', 342, -279)
      write('DIAGONAL NORTE', 360, 242, 0.64)
    }
    if (expanded || team) {
      for (const b of barrios) write(b.name.toUpperCase(), b.x * (team ? 1 : 0.94), b.z + 24 / s, 0, true)
      for (const [name,,X,Z] of puntosSur) write(name.toUpperCase(),X+105,Z-14,0,true)
    } else {
      write('CERRITO', -77, -286, -PI / 2)
      write('PLAZA LAVALLE', -255, -327, -PI / 2)
    }
  } else {
    if (Math.abs(me.z) > 19 && Math.abs(x) < 585) write('Corrientes', x + 5, -13)
    if (Math.abs(me.x) > 56) write('9 de Julio', 8, z, -PI / 2)
    for (const b of barrios)
      if (Math.abs(x - b.x) < 90 && Math.abs(z - b.z - 55) < 100) write(b.name, b.x, b.z + 55, 0, true)
  }
  const used = [[(me.x - x) * s, (me.z - z) * s]]
  const pins = []
  for (const i of places.keys()) {
    if (team) break
    if (south !== (places[i][6] === 'lanus')) continue
    const supply = places[i][6] === 'armerias'
    if (!south && !big && !supply && (i === 0 || i > 3)) continue
    let px = (places[i][2] - x) * s,
      pz = (places[i][3] - z) * s
    if (big && $('[data-to="' + i + '"]')?.hidden) continue
    if (
      !big &&
      south &&
      (Math.hypot(px, pz) > w / 2 - 12 || used.some(([u, v]) => Math.hypot(u - px, v - pz) < 29))
    )
      continue
    if (!big && south) used.push([px, pz])
    if (!big && supply && Math.hypot(px, pz) > w / 2 - 10) continue
    if (big || supply) {
      // In the city-wide view many central stops share a few pixels.
      // Keep their labels close to the destination and off the player arrow.
      const ox = px,
        oz = pz
      search: for (let ring = 0; ring < 8; ring++) {
        const count = Math.max(1, ring * 6)
        for (let j = 0; j < count; j++) {
          const a = (TAU * j) / count
          px = ox + Math.cos(a) * ring * 32
          pz = oz + Math.sin(a) * ring * 32
          if (Math.abs(px) > w / 2 - 16 || Math.abs(pz) > h / 2 - 16) continue
          if (!used.some(([u, v]) => Math.hypot(u - px, v - pz) < 30)) break search
        }
      }
      used.push([px, pz])
      if (px !== ox || pz !== oz) {
        c.beginPath()
        c.moveTo(ox, oz)
        c.lineTo(px, pz)
        c.strokeStyle = supply ? '#76e6ff' : '#ffda78'
        c.lineWidth = 1.8
        c.stroke()
      }
    }
    pins.push({ i, px, pz, supply })
  }
  // Draw the numbers last so a displaced neighbour's line cannot cross them.
  for (const { i, px, pz, supply } of pins) {
    c.beginPath()
    if (supply) c.roundRect(px - 14, pz - 14, 28, 28, 7)
    else c.arc(px, pz, 12, 0, TAU)
    c.fillStyle = supply ? '#76e6ff' : '#ffd24a'
    c.fill()
    if (supply) {
      c.lineWidth = 2
      c.strokeStyle = '#0b1721'
      c.stroke()
    }
    c.fillStyle = '#141b20'
    c.font = 'bold 15px Arial'
    c.textAlign = 'center'
    c.fillText(String(south ? puntosLanus.indexOf(places[i]) + 1 : i + 1), px, pz + 6)
  }
  if (!big && !p.drive)
    for (const car of vehicles) {
      if (!car.parked || Math.hypot(car.x - x, car.z - z) > 104) continue
      c.save()
      c.translate((car.x - x) * s, (car.z - z) * s)
      c.rotate(-car.a)
      c.fillStyle = '#95dbff'
      c.fillRect(-4, -7, 8, 14)
      c.fillStyle = '#203541'
      c.fillRect(-3, -3, 6, 6)
      c.restore()
    }
  if (!south) marcadores(c, p, big, s, x, z)
  if (p.incoming?.length) {
    c.save()
    const beat = (performance.now() % 1100) / 1100
    c.fillStyle = '#ff693d'
    c.strokeStyle = '#ff9d65'
    c.lineWidth = 2
    for (const point of p.incoming) {
      if (enLanus(point.z) !== south) continue
      const px = (point.x - x) * s,
        pz = (point.z - z) * s
      c.beginPath()
      c.arc(px, pz, big ? 2.4 : 3.8, 0, 2 * PI)
      c.fill()
      c.globalAlpha = (1 - beat) * 0.9
      c.beginPath()
      c.arc(px, pz, 4 + 8 * beat, 0, 2 * PI)
      c.stroke()
      c.globalAlpha = 1
    }
    c.restore()
  }
  dibujarEquipo(c, members, me, big, s, x, z, used)
  c.translate((me.x - x) * s, (me.z - z) * s)
  c.rotate(PI - p.a)
  c.beginPath()
  c.moveTo(0, -17)
  c.lineTo(13, 14)
  c.lineTo(0, 9)
  c.lineTo(-13, 14)
  c.closePath()
  c.fillStyle = '#fff'
  c.strokeStyle = '#112630'
  c.lineWidth = 4
  c.stroke()
  c.fill()
  c.restore()
  if (big) {
    c.save()
    const credit = '© OpenStreetMap contributors · openstreetmap.org/copyright'
    c.font = '600 14px Arial'
    const width = Math.min(w, c.measureText(credit).width + 32)
    c.fillStyle = '#101b23e6'
    c.fillRect(w - width, h - 25, width, 25)
    c.fillStyle = '#e5edf2'
    c.textAlign = 'right'
    c.textBaseline = 'middle'
    c.fillText(credit, w - 16, h - 12, width - 32)
    c.restore()
  }
  if (!big) {
    c.font = 'bold 19px Arial'
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.fillText('N', 155, 28)
  }
}
export function toast(text) {
  $('#notice').textContent = text
  $('#notice').classList.add('seen')
  clearTimeout(timer)
  timer = setTimeout(() => $('#notice').classList.remove('seen'), 2600)
}
function clock(t) {
  let m = Math.floor(t * 60) % 1440
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
}
export function drawUI(p, state, action, audio) {
  let { hour, rain, mode } = state,
    t = clock(hour),
    ic = rain > 0.4 ? 'rain' : hour < 6 || hour >= 19.5 ? 'moon' : 'sun'
  const south = enLanus(p.z)
  let loc = south
    ? streetName(p.x, p.z)
    : p.ride
      ? 'Mirador Obelisco'
      : p.indoors
        ? 'Pizzería Güerrín'
        : Math.abs(p.x) < 45 && Math.abs(p.z) < 115
          ? 'Plaza de la República'
          : closest(p.x, p.z).road?.name || 'Av. Corrientes'
  if (
    !p.drive &&
    Math.abs(p.x + 0.026 * p.z) < 3.3 &&
    [186, 224, -183, -216].some((z) => Math.abs(z - p.z) < 15.5)
  )
    loc = 'Metrobús Obelisco ' + (p.z < 0 ? 'Norte' : 'Sur')
  if (loc === 'Av. Corrientes') loc = 'Avenida Corrientes'
  if (p.x < -196 && p.x > -310 && p.z < -144 && p.z > -509) loc = 'Plaza Lavalle'
  const zone = south ? (lateral(p.x, p.z) < 0 ? 'Lanús Oeste' : 'Lanús Este') : zona(p.x, p.z)
  if (oldZone !== zone) {
    $('#zone').textContent = zone + '  /  BUENOS AIRES'
    oldZone = zone
  }
  if (!south) for (const b of barrios) if (b.contains(p.x, p.z)) loc = b.name
  if(!south && Math.abs(p.x-terminalConstitucion[0])<88 && p.z>2549 && p.z<2895)
    loc=p.z<terminalConstitucion[1]?'Plaza Constitución':'Estación Constitución'
  if (p.transit)
    loc =
      'Línea ' +
      p.transit.o.line +
      ' · ' +
      (p.transit.stop != null ? 'Parada solicitada' : p.transit.o.people.length + ' pasajeros')
  if (p.localLabel) loc = p.localLabel
  if (oldLoc !== loc) {
    $('#where').textContent = oldLoc = loc
  }
  if (oldTime !== t + ic) {
    $('#clock').innerHTML = icon(ic) + t
    oldTime = t + ic
    $('#stamp').textContent = t
  }
  if (oldAudio !== audio) {
    $('#sound').innerHTML = icon(audio ? 'sound' : 'mute')
    oldAudio = audio
  }
  $('#interact').classList.toggle('exit', !!(p.drive || p.shared))
  $('#hud').toggleAttribute('data-passenger', !!p.shared)
  if (oldAction !== action) {
    const interact = $('#interact')
    interact.replaceChildren()
    if (action) {
      const key = document.createElement('kbd')
      key.textContent = 'E'
      interact.append(key, String(action))
    }
    interact.hidden = !action
    oldAction = action
  }
  $('#guide').hidden = !!p.change
  $('#cam').hidden = !p.drive || !!p.change
  $('#touchRun').textContent = p.drive ? 'Ⅱ' : '⇧'
  $('#touchRun').setAttribute('aria-label', p.drive ? 'Frenar' : 'Correr')
  let modeName = p.shared ? 'amigo' : p.transit ? 'viaje' : p.drive ? 'Bajar' : 'Manejar'
  if (p.ride === 'steps' && p.x > 0.29) modeName = 'cabina'
  if (p.localLabel) modeName = 'local'
  if (oldMode !== modeName + p.ride) {
    oldMode = modeName + p.ride
    $('#guide').innerHTML = p.shared
      ? '<kbd>← →</kbd> Mirar <kbd>E</kbd> Bajar al frenar <kbd>Tab</kbd> Equipo'
      : p.localLabel
        ? '<kbd>W A S D</kbd> Recorrer <kbd>E</kbd> Interactuar'
        : p.transit
          ? '<kbd>W A S D</kbd> Recorrer <kbd>B</kbd> Timbre <kbd>E</kbd> Manejar adelante o bajar en la puerta'
          : p.ride
            ? modeName === 'cabina'
              ? 'Arrastrá para mirar'
              : p.ride === 'steps'
                ? '<kbd>W A S D</kbd> Caminá hasta el ascensor'
                : p.ride === 'top'
                  ? '<kbd>W A S D</kbd> Recorrer el mirador'
                  : p.ride === 'spiral' || p.ride === 'down'
                    ? '<kbd>W</kbd> Avanzar <kbd>S</kbd> Volver <kbd>A D</kbd> Desplazarte'
                    : 'Arrastrá para mirar'
            : p.drive
              ? '<kbd>W A S D</kbd> Conducir <kbd>C</kbd> Cámara <kbd>Espacio</kbd> Frenar'
              : '<kbd>W A S D</kbd> Caminar <kbd>Shift</kbd> Correr <kbd>E</kbd> Subir a un vehículo'
  }
  if (mode === 'climate') {
    $('#live').classList.toggle('active', state.live)
    $('#live').textContent = state.live ? 'Desactivar sincronización' : 'Sincronizar con Buenos Aires'
    const personal = state.personalSky || state.personalHour
    $('#roomWeather').hidden = !state.guest || !personal
    $('#forecast').textContent =
      state.status ||
      (state.guest
        ? personal
          ? 'Tus cambios solo se ven en tu pantalla.'
          : 'Estás siguiendo a la sala. Elegí otra hora o clima para cambiar tu vista.'
        : 'Hora y clima actuales de Open-Meteo · Requiere conexión')
    if (document.activeElement !== $('#hour')) $('#hour').value = hour
    $('#autoTime').checked = state.auto
    document
      .querySelectorAll('[data-sky]')
      .forEach((b) => b.classList.toggle('active', +b.dataset.sky === state.sky))
  }
  const withTeam = !!(p.mapFriends || p.friends)?.length
  $('#hud').toggleAttribute('data-map-team', withTeam)
  if (mode === 'mapPanel') {
    if (withTeam || p.incoming || !$('[data-cat="equipo"]').hidden) mapDraw($('#big'), p, true)
  } else if (!mode && (!p.localLabel || withTeam)) mapDraw($('#mini'), p)
}
let previousSpeed = ''
export function showSpeed(p) {
  const next = p.drive
    ? '<strong>' +
      Math.round(Math.abs(p.speed) * 3.6) +
      '</strong> km/h · ' +
      (p.bus ? 'Línea ' + p.car.line : models[p.model]) +
      (salud(p.car) < 100 && !$('#hud').hasAttribute('data-z') ? ' · ' + Math.ceil(salud(p.car)) + '%' : '')
    : ''
  if (previousSpeed !== next) $('#speed').innerHTML = previousSpeed = next
}
