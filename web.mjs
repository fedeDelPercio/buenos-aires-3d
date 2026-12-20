import { build } from 'vite'
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import sharp from 'sharp'
import { textureFiles } from './src/recursos.js'

// This is a dedicated Vercel project. Only include files referenced by the game.
// Keep local art, working files, QA captures and the offline edition out of it.
const outDir = 'web-release/public'
const files = {}
const data = new Map()
let original = 0
for (const name of [
  ...Object.values(textureFiles),
  'mapa.json',
  'julio.mp3',
  'parada.mp3',
  'agua.mp3',
  'alto-guiso.mp3',
  'aguante-lanu.mp3',
  'calle.mp3',
  ...['alfajores', 'pellegrini', 'uruguay', 'florida', 'gol', 'radio', 'dale'].map((id) => id + '.mp3'),
]) {
  let bytes = await readFile('public/' + name)
  original += bytes.length
  let filename = name
  if (name.endsWith('.png') && name !== 'piojos.png') {
    const webp = await sharp(bytes).webp({ quality: 95, alphaQuality: 100, smartSubsample: true }).toBuffer()
    if (webp.length < bytes.length) {
      bytes = webp
      filename = name.replace(/\.png$/, '.webp')
    }
  }
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 14)
  files[name] = './assets/' + hash + '-' + filename
  data.set(files[name], bytes)
}
const site = 'https://buenos-aires-3d-dun.vercel.app/'
await build({
  base: './',
  publicDir: false,
  plugins: [
    {
      name: 'portada-publica',
      transformIndexHtml() {
        const meta = {
          'og:url': site,
          'og:type': 'website',
          'og:locale': 'es_AR',
          'og:image': site + 'bagame.jpg',
          'og:image:width': '1200',
          'og:image:height': '630',
          'og:image:alt': 'BAGAME · La Plaza de la República y el Obelisco al atardecer',
        }
        return [
          // Let the browser fetch voices at low priority while the city starts.
          // Reuse these requests when Web Audio is unlocked by a gesture.
          ...['julio.mp3', 'parada.mp3', 'calle.mp3'].map((name) => ({
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'fetch',
              href: files[name],
              crossorigin: 'anonymous',
              fetchpriority: 'low',
            },
          })),
          ...Object.entries(meta).map(([property, content]) => ({
            tag: 'meta',
            attrs: { property, content },
          })),
          { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
        ]
      },
    },
  ],
  define: { 'window.cityFiles': JSON.stringify(files), 'window.bagameTrailer': JSON.stringify('/trailer') },
  build: { outDir, emptyOutDir: true },
})
await writeFile(outDir + '/obelisco.jpg', await readFile('datos/obelisco-web.jpg'))
// El tráiler se sirve aparte. Abrir una partida no descarga el video.
const poster = await readFile('trailer/trailer.html', 'utf8')
const logo = (await readFile('index.html', 'utf8')).match(/<svg class="bagame"[\s\S]*?<\/svg>/)[0]
await writeFile(outDir + '/trailer.html', poster.replaceAll('{{site}}', site).replace('{{logo}}', logo))
await copyFile('trailer/BAGAME.mp4', outDir + '/BAGAME.mp4')
await copyFile('trailer/portada.jpg', outDir + '/bagame.jpg')
for (const [url, bytes] of data) await writeFile(outDir + '/' + url, bytes)
await mkdir('web-release/api', { recursive: true })
for (const name of ['api/jugar.js', 'protocol.mjs', 'package-lock.json', 'package.json'])
  await copyFile('online/' + name, 'web-release/' + name)
await writeFile(
  'web-release/vercel.json',
  JSON.stringify(
    {
      framework: null,
      regions: ['gru1'],
      outputDirectory: 'public',
      rewrites: [{ source: '/trailer', destination: '/trailer.html' }],
      headers: [
        {
          source: '/(.*)',
          headers: [
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'X-Frame-Options', value: 'DENY' },
            { key: 'Referrer-Policy', value: 'no-referrer' },
            { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
            {
              key: 'Content-Security-Policy',
              value: [
                "default-src 'self'",
                "script-src 'self'",
                "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data: blob:",
                "font-src 'self' data:",
                "media-src 'self' blob: data:",
                "connect-src 'self' wss://buenos-aires-3d-dun.vercel.app https://api.open-meteo.com",
                "object-src 'none'",
                "frame-ancestors 'none'",
                "base-uri 'none'",
                "form-action 'self'",
              ].join('; '),
            },
          ],
        },
        {
          source: '/assets/(.*)',
          headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
        },
      ],
    },
    null,
    2,
  ),
)
console.log(
  'Archivos del juego en MB',
  original / 1e6,
  '→',
  [...data.values()].reduce((n, b) => n + b.length, 0) / 1e6,
)
