import server from './api/jugar.js'
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { extname } from 'node:path'
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  jpg: 'image/jpeg',
  png: 'image/png',
  woff2: 'font/woff2',
  json: 'application/json',
}
export function host(port = 5277) {
  const site = createServer((req, res) => {
    const path = req.url.split('?')[0]
    if (path === '/api/jugar') return server.emit('request', req, res)
    const file = path === '/' ? '/index.html' : path === '/trailer' ? '/trailer.html' : path
    if (!/^\/(assets\/)?[\w.-]+$/.test(file) || file.includes('..')) {
      res.writeHead(404)
      res.end()
      return
    }
    res.setHeader('Content-Type', types[extname(file).slice(1)] || 'application/octet-stream')
    createReadStream(new URL('../web-release/public' + file, import.meta.url))
      .on('error', () => {
        res.writeHead(404)
        res.end()
      })
      .pipe(res)
  })
  site.on('upgrade', (...args) => server.emit('upgrade', ...args))
  return site.listen(port, '127.0.0.1')
}
if (process.argv[1]?.endsWith('local.mjs')) host()
