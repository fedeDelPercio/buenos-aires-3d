import fs from 'node:fs'
import { build } from 'esbuild'
const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  outdir: 'offline',
  write: false,
  loader: { '.woff': 'dataurl', '.woff2': 'dataurl' },
})
let js = outputFiles.find((x) => x.path.endsWith('.js')).text
let css = outputFiles.find((x) => x.path.endsWith('.css')).text
let files = {}
for (let file of fs.readdirSync('public'))
  if (file !== 'locales.png' && /\.(png|jpg|mp3)$/.test(file))
    files[file] =
      (file.endsWith('mp3') ? 'data:audio/mpeg' : 'data:image/' + (file.endsWith('png') ? 'png' : 'jpeg')) +
      ';base64,' +
      fs.readFileSync('public/' + file).toString('base64')
let preload =
  'window.cityFiles=' +
  JSON.stringify(files) +
  ';window.cityData=' +
  fs.readFileSync('public/mapa.json', 'utf8') +
  ';'
let html = fs
  .readFileSync('index.html', 'utf8')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script type="module".*?<\/script>/,
    () => '<script>' + (preload + js).replace(/<\/script/gi, '<\\/script') + '</script>',
  )
fs.writeFileSync('BAGAME.html', html)
// Conservar la ruta que usan las pruebas y los accesos directos anteriores.
fs.copyFileSync('BAGAME.html', 'Buenos Aires.html')
console.log('BAGAME.html', Math.round((html.length / 1024 / 1024) * 10) / 10, 'MB')
