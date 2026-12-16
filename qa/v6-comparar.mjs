import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
function envelope(f) {
  const bytes = execFileSync(
    'ffmpeg',
    [
      '-nostdin',
      '-loglevel',
      'error',
      '-i',
      f,
      '-af',
      'highpass=f=350,lowpass=f=3100',
      '-ar',
      '8000',
      '-ac',
      '1',
      '-f',
      's16le',
      '-',
    ],
    { maxBuffer: 3000000 },
  )
  const a = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2)
  const env = []
  for (let i = 0; i < a.length - 80; i += 40) {
    let energy = 0
    for (let k = 0; k < 80; k++) energy += a[i + k] ** 2
    env.push(Math.log(energy + 1))
  }
  return env
}
const data = []
for (const [key, short] of [
  ['julio', 'qa/julio-largo.mp3'],
  ['parada', 'qa/atiendo-boludos.mp3'],
]) {
  const old = envelope(short).slice(37, -40)
  const track = envelope('public/' + key + '.mp3')
  let best = -1,
    t = 0
  const n = old.length,
    x = old.reduce((s, v) => s + v, 0) / n
  for (let i = 0; i < track.length - n; i++) {
    let e = 0,
      h = 0,
      f = 0,
      mean = 0
    for (let j = 0; j < n; j++) {
      const v = old[j] - x,
        u = track[i + j]
      e += v * u
      h += v * v
      f += u * u
      mean += u
    }
    const corr = e / Math.sqrt(h * (f - (mean * mean) / n))
    if (corr > best) {
      best = corr
      t = i
    }
  }
  data.push({ key, seconds: track.length / 200, originalClipStartsAt: (t - 37) / 200, correlation: best })
}
console.log(data)
fs.writeFileSync('qa/v6-comparar.json', JSON.stringify(data, null, 2))
