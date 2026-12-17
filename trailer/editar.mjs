// Edición a 24 cuadros por segundo. Leer los JPEG originales en el orden del
// guion evita duplicarlos o recodificar cada toma antes de la mezcla final.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile, mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import { dir, tomas, duracion, fps } from './plan.mjs'
const W = 1920,
  H = 1080
const oro = '#ffda39',
  tinta = '#101620'
const svg = (w, h, contents) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${contents}</svg>`,
  )
const type = (x, y, size, text, fill = 'white', tracking = 0, anchor = 'start') =>
  `<text x="${x}" y="${y}" font-family="Arial" font-weight="900" font-size="${size}" text-anchor="${anchor}" fill="${fill}" letter-spacing="${tracking}">${text}</text>`
const html = await readFile('index.html', 'utf8')
const wordmark = Buffer.from(html.match(/<svg class="bagame"[\s\S]*?<\/svg>/)[0])
const logo = (width) => sharp(wordmark, { density: 320 }).resize(width).png().toBuffer()
const gradient = svg(
  W,
  H,
  `<defs><linearGradient id="b" x2="0" y2="1"><stop offset="0" stop-color="#050e18" stop-opacity="0"/><stop offset="1" stop-color="#050e18" stop-opacity=".90"/></linearGradient></defs><rect y="460" width="1920" height="620" fill="url(#b)"/>`,
)
const intro = await sharp(gradient)
  .composite([
    { input: await logo(716), left: 99, top: 784 },
    {
      input: svg(800, 60, type(1, 33, 29, 'BUENOS AIRES EN MUNDO ABIERTO', '#fff', 4)),
      left: 104,
      top: 929,
    },
  ])
  .png()
  .toBuffer()
const tv = svg(
  536,
  74,
  `<path fill="${tinta}" d="M16 3H535L521 71H0Z"/><path fill="${oro}" d="M16 3H210L196 71H0Z"/><circle cx="50" cy="37" r="10" fill="#df3026"/>${type(72, 49, 32, 'VIVO', tinta, 3)}${type(228, 47, 26, 'AV. CORRIENTES', '#fff', 1)}`,
)
const band = svg(
  724,
  93,
  `<path fill="${oro}" d="M16 0H670L655 93H0ZM680 0H699L684 93H665ZM708 0H720L705 93H693Z"/>${type(338, 61, 38, 'JUGÁ EN TU NAVEGADOR', tinta, 2, 'middle')}`,
)
const shade = svg(W, H, '<rect width="1920" height="1080" fill="#08111c" opacity=".76"/>')
const wipe = svg(888, H, `<path d="M208 0H886L708 1080H30Z M177 0H192L14 1080H0Z" fill="${oro}"/>`)
const filters = [
  '[0:v]setsar=1,scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,eq=contrast=1.035:saturation=1.105:brightness=0.007,fade=t=in:st=0:d=0.34[base]',
]
const inputs = [
  '-f',
  'image2pipe',
  '-framerate',
  String(fps),
  '-vcodec',
  'mjpeg',
  '-i',
  'pipe:0',
  '-i',
  dir + '/banda.wav',
]
let k = 0,
  last = 'base'
async function layer(src, start, end, x, y, fadeIn = 0, fadeOut = 0) {
  const name = dir + '/fx' + k + '.png'
  await sharp(src).png().toFile(name)
  inputs.push('-framerate', String(fps), '-i', name)
  const f = [
    'format=rgba',
    'loop=loop=-1:size=1:start=0',
    'trim=duration=' + (end - start + 0.125),
    'setpts=N/(' + fps + '*TB)',
  ]
  if (fadeIn) f.push('fade=t=in:st=0:d=' + fadeIn + ':alpha=1')
  if (fadeOut) f.push('fade=t=out:st=' + (end - start - fadeOut) + ':d=' + fadeOut + ':alpha=1')
  f.push('setpts=PTS+' + start + '/TB')
  filters.push('[' + (k + 2) + ':v]' + f.join(',') + '[l' + k + ']')
  filters.push(
    `[${last}][l${k}]overlay=x='${x}':y='${y}':eof_action=pass:enable='gte(t,${start})*lt(t,${end})'[v${k}]`,
  )
  last = 'v' + k++
}
await mkdir(dir, { recursive: true })
await layer(intro, 0.4, 3.86, 0, '38*pow(max(0,1-(t-0.4)/0.45),3)', 0.26, 0.27)
await layer(tv, 17, 24, '78-590*pow(max(0,1-(t-17)/.23),3)', 66)
const subs = [
  [17, 17.8, 'Ajá.'],
  [17.82, 19.55, '¿Ajá? ¡Ajá, ajá!', true],
  [19.55, 19.93, 'Sí.'],
  [19.94, 20.56, '¡No!', true],
  [20.56, 21.34, '¡Ajá no!', true],
  [21.38, 22.79, '¡Ajá las pelotas, boludo!', true],
  [22.79, 24, '¡Me cagué todo, boludo!', true],
]
for (const [from, to, s, on] of subs) {
  const w = roundEven(64 + Math.max(5, s.length) * 34)
  await layer(
    svg(
      w,
      94,
      `<rect x="3" width="${w - 6}" height="94" rx="8" fill="#070d13" opacity=".85"/>${type(w / 2, 67, 56, s, on ? oro : 'white', 0, 'middle')}`,
    ),
    from,
    to,
    (W - w) / 2,
    888,
  )
}
function roundEven(x) {
  return 2 * Math.round(x / 2)
}
await layer(shade, 37.9, duracion, 0, 0, 0.27)
await layer(await logo(1250), 38, duracion, '335-170*pow(max(0,1-(t-38)/.39),3)', 356, 0.12)
await layer(band, 38.48, duracion, 598, '639+40*pow(max(0,1-(t-38.48)/.3),3)', 0.18)
await layer(wipe, 37.79, 38.27, '-898+6100*(t-37.79)', 0)
filters.push('[' + last + ']fade=t=out:st=41.46:d=.49,format=yuv420p[fin]')
await sharp(dir + '/obelisco/0026.jpg')
  .composite([{ input: intro }])
  .jpeg({ quality: 94 })
  .toFile(dir + '/portada.jpg')
await sharp(dir + '/portada.jpg')
  .resize(1200, 630)
  .jpeg({ quality: 90 })
  .toFile('trailer/portada.jpg')
if (process.argv.includes('--arte')) process.exit()
const small = process.argv.includes('--prueba')
const master = process.argv.includes('--master')
const ff = spawn(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-filter_complex_threads',
    '3',
    ...inputs,
    '-filter_complex',
    filters.join(';').replaceAll('d=.', 'd=0.'),
    '-map',
    '[fin]',
    '-map',
    '1:a:0',
    '-c:v',
    'libx264',
    '-threads',
    '6',
    '-preset',
    small ? 'ultrafast' : 'fast',
    '-crf',
    small ? '26' : master ? '17' : '19',
    '-maxrate',
    master ? '13M' : '8M',
    '-bufsize',
    master ? '19M' : '12M',
    '-pix_fmt',
    'yuv420p',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-c:a',
    'aac',
    '-b:a',
    '224k',
    '-ar',
    '48000',
    '-movflags',
    '+faststart',
    '-t',
    String(duracion),
    '-metadata',
    'title=BAGAME · Tráiler',
    '-metadata',
    'comment=Capturado en el juego · Buenos Aires',
    small ? dir + '/prueba.mp4' : master ? 'trailer/BAGAME-master.mp4' : 'trailer/BAGAME.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const done = once(ff, 'close')
ff.stdin.on('error', (e) => {
  if (e.code !== 'EPIPE') throw e
})
for (const [id, seconds] of tomas) {
  for (let i = 0; i < seconds * fps; i++) {
    const b = await readFile(dir + '/' + id + '/' + String(i).padStart(4, '0') + '.jpg')
    if (!ff.stdin.write(b)) await once(ff.stdin, 'drain')
  }
  console.log(id)
}
ff.stdin.end()
const [code] = await done
if (code) throw Error('FFmpeg terminó con código ' + code)
