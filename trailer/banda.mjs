// Banda original. Pulso de 120 bpm, acentos 3+3+2 y respuesta de fuelle.
// Se mezcla fuera del navegador para evitar saltos al renderizar cuadro a cuadro.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { audioJulio, inicio, dir, duracion } from './plan.mjs'
const sr = 48000,
  n = duracion * sr,
  tau = 2 * Math.PI
const { exp, sin, tanh, cos, min, max, pow, round } = Math
const L = new Float32Array(n),
  R = new Float32Array(n)
let seed = 1936
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
const hz = (m) => 440 * pow(2, (m - 69) / 12)
const clip = (x) => min(1, max(0, x))
function play(time, duration, amp, wave, pan = 0, attack = 0.003, release = 0.014) {
  const start = round(time * sr),
    frames = round(duration * sr)
  const l = amp * Math.sqrt(1 - pan),
    r = amp * Math.sqrt(1 + pan)
  for (let i = 0; i < frames && start + i < n; i++) {
    const t = i / sr
    const v = wave(t, i) * min(1, t / attack, (duration - t) / release)
    if (start + i >= 0) {
      L[start + i] += v * l
      R[start + i] += v * r
    }
  }
}
function kick(time, amp = 1) {
  play(
    time,
    0.52,
    0.54 * amp,
    (t) =>
      tanh(1.4 * sin(tau * (50 * t + 1.66 * (1 - exp(-44 * t))))) * exp(-8 * t) +
      0.16 * rand() * exp(-420 * t),
    0,
    0.0006,
  )
}
function snare(time, amp = 1) {
  play(
    time,
    0.21,
    0.22 * amp,
    (t) => (rand() + 0.52 * sin(tau * (193 * t + 0.25 * (1 - exp(-139 * t))))) * exp(-20 * t),
    -0.05,
    0.0006,
  )
  for (const d of [0, 0.011, 0.024]) {
    let f = 0
    play(
      time + d,
      0.16,
      0.162 * amp,
      (t) => {
        const v = rand()
        f += 0.25 * (v - f)
        return (v - f) * exp(-t * (d === 0.024 ? 16 : 99))
      },
      d === 0 ? 0.38 : -0.39,
      0.0004,
    )
  }
}
function hat(time, amp, long = false) {
  let f = 0
  play(
    time,
    long ? 0.33 : 0.104,
    amp,
    (t) => {
      const x = rand(),
        v = x - f
      f = x
      return v * exp(-t * (long ? 14 : 47))
    },
    rand() * 0.62,
    0.0009,
  )
}
function bass(time, m, duration, amp = 1) {
  const w = hz(m) * tau
  play(
    time,
    duration,
    0.245 * amp,
    (t) => tanh(1.32 * sin(w * t) + 0.42 * sin(w * t * 2) + 0.15 * sin(w * t * 3)) * exp(-2.8 * t),
    0,
    0.006,
    0.055,
  )
}
function string(time, m, duration, amp, pan) {
  const w = hz(m) * tau
  play(
    time,
    duration,
    amp,
    (t) =>
      exp(-3.6 * t) *
      (sin(w * t) +
        0.34 * sin(w * t * 2.002) +
        0.22 * sin(w * t * 3.009) * exp(-6 * t) +
        0.13 * sin(w * t * 5.008) * exp(-13 * t) +
        0.23 * rand() * exp(-100 * t)),
    pan,
    0.002,
    0.08,
  )
}
function reed(time, m, duration, amp) {
  for (const bank of [-1, 1]) {
    const w = hz(m) * tau * (1 + bank * 0.002)
    play(
      time,
      duration,
      amp,
      (t) => {
        const a = w * t + 0.055 * sin(33 * t)
        return (
          (0.82 + 0.18 * sin(25 * t)) *
          tanh(
            0.82 * sin(a) + 0.45 * sin(2 * a) + 0.28 * sin(3 * a) + 0.16 * sin(a * 5) + 0.1 * sin(a * 7),
          )
        )
      },
      bank * 0.36,
      0.029,
      0.06,
    )
  }
}
const chords = [
  [38, 57, 62, 65, 69],
  [34, 58, 62, 65, 69],
  [41, 57, 60, 65, 69],
  [36, 55, 60, 64, 67],
]
for (let i = 0; i <= 19; i++) {
  if (i === 9 || i === 10 || i === 11) continue
  const time = i * 2
  const [root, ...chord] = chords[i === 19 ? 0 : i % 4]
  const end = i === 19,
    level = i === 8 ? 0.55 : i === 0 ? 0.68 : 1
  if (end) {
    kick(time, 1.2)
    bass(time, root - 12, 1.3)
    for (const [j, m] of chord.entries()) {
      string(time + j * 0.024, m, 2, 0.135, (j - 1.5) * 0.4)
      reed(time + j * 0.03, m, 1.6, 0.041)
    }
    string(time + 0.25, 74, 1.9, 0.14, 0.22)
    string(time + 0.5, 81, 2.1, 0.08, -0.14)
    break
  }
  for (let j = 0; j < 8; j++) {
    const at = time + j * 0.25
    if (at >= 16.77) {
      if (at < 24) break
    }
    const accent = j === 0 || j === 3 || j === 6
    const soft = i === 0 || i === 8 || i === 12 || i === 15
    if (j === 0 || (!soft && [3, 4, 7].includes(j))) kick(at, level * (j === 7 ? 0.56 : j === 3 ? 0.7 : 1))
    if (!soft && j % 4 === 2) snare(at + 0.009, i > 15 ? 1.11 : 0.91)
    if (!soft || j % 2 === 1) {
      hat(at, level * (j % 2 ? 0.081 : 0.047), j === 5)
      hat(at + 0.134, 0.036 * level)
    }
    if (accent || j === 5)
      bass(
        at,
        j === 5 ? root + 7 : j === 3 ? root : root - 12,
        j === 0 ? 0.53 : j === 3 ? 0.38 : 0.209,
        level,
      )
    if (accent) {
      for (const [k, m] of chord.entries()) {
        string(at + k * 0.009, m, 0.43, level * 0.07, (k - 1.5) * 0.44)
        if (!soft) string(at + 0.028 + k * 0.007, m + 12, 0.18, level * 0.023, (1.5 - k) * 0.46)
      }
    } else string(at + 0.007, chord[(j + i) % 4] + 12, 0.3, 0.07 * level, rand() * 0.5)
  }
}
for (const t of [2, 6, 12, 26, 34]) {
  const motif =
    t === 6 || t === 26 ? [69, 70, 69, 67, 65, 67, 69, 72, 69] : [74, 72, 69, 65, 69, 72, 74, 77, 76]
  const offset = [0, 0.375, 0.75, 1, 1.5, 2, 2.25, 2.75, 3.5]
  for (const [i, m] of motif.entries()) {
    const at = t + offset[i],
      duration = (offset[i + 1] ?? 4) - offset[i] - 0.014
    reed(at, m, duration, t > 32 ? 0.089 : 0.063)
    if (i % 3 === 0) reed(at, m - 12, duration, 0.038)
  }
}
for (const time of [3.5, 9.5, 16.5, 25.5, 32.5, 37.5]) {
  for (let i = 0; i < 4; i++) snare(time + i * 0.125, 0.31 + 0.14 * i)
}
for (const delay of [0.144, 0.238, 0.374, 0.75]) {
  const d = round(delay * sr)
  for (let i = d; i < n; i++) {
    const g = 0.085 * clip((delay + 0.165 - i / sr + 17) * 4) + 0.062 * clip((i / sr - 24) * 5)
    L[i] += R[i - d] * g
    R[i] += L[i - d] * g
  }
}
// Paisaje sonoro y transiciones.
function air(at, d, vol, cut, pan = 0, attack = 0.04, release = 0.14) {
  let v = 0
  play(
    at,
    d,
    vol,
    () => {
      v += (rand() - v) * cut
      return v
    },
    pan,
    attack,
    release,
  )
}
function note(at, d, h, vol, pan = 0) {
  play(at, d, vol, (t) => sin(h * tau * t) + 0.25 * sin(2 * h * tau * t), pan, 0.009, 0.04)
}
for (const t of [4, 6, 10, 12, 29, 33, 38]) {
  air(t - 0.38, 0.6, 0.26, 0.088, 0.36, 0.38, 0.22)
  air(t - 0.3, 0.55, 0.14, 0.18, -0.36, 0.3, 0.25)
  play(t, 0.74, 0.26, (u) => sin(tau * (33 * u + 1.5 * (1 - exp(-21 * u)))) * exp(-6 * u))
}
for (const side of [-0.71, 0.65]) {
  air(0, 16.98, 0.24, 0.018, side, 0.56, 0.6)
  air(9.84, 2.29, 0.074, 0.85, side, 0.24, 0.21)
  air(12, 5, 0.081, 0.12, side, 0.32, 0.22)
  air(25.5, 7.68, 0.34, 0.018, side, 1, 0.53)
  air(32.8, 8.4, 0.29, 0.07, side, 0.45, 2.9)
}
for (const t of [1.26, 1.66, 4.35])
  for (const f of [349, 440]) note(t, t === 1.66 ? 0.32 : 0.17, f, 0.021, -0.42)
for (const [at, d, f, g] of [
  [3.8, 2.2, 54, 9],
  [5.83, 2.55, 69, 27],
  [8.35, 1.67, 82, 14],
  [10, 2.1, 78, 14],
]) {
  play(
    at,
    d,
    0.069,
    (t) => {
      const a = tau * (f * t + (g * t * t) / 2 + 0.018 * sin(45 * t))
      return tanh(sin(a) + 0.85 * sin(a * 2) + 0.35 * sin(a * 4) + 0.22 * sin(a * 6))
    },
    -0.03,
    0.15,
    0.21,
  )
}
for (const t of [10.07, 10.76, 11.45]) air(t, 0.34, 0.16, 0.17, -0.14, 0.068, 0.24)
for (const f of [1050, 1312, 1760]) play(15.59, 0.53, 0.048, (t) => sin(tau * f * t) * exp(-8 * t))
note(24, 0.17, 1060, 0.068)
note(24.108, 0.18, 1410, 0.066)
play(26, 3.25, 0.047, (t) => sin(tau * (713 * t - 36 * t * t) + sin(28 * t) * 0.34), 0.27, 0.67, 0.52)
for (let i = 0; i < 12; i++) air(26 + i * 0.136 + i * i * 0.009, 0.09, 0.18, 0.055, -0.24, 0.004, 0.084)
air(29, 0.69, 0.22, 0.39, -0.18, 0.1, 0.28)
note(28.62, 0.16, 726, 0.049)
for (let j = 0; j < 3; j++) note(30.35 + j * 0.22, 0.11, 907, 0.053, 0.28)
for (let j = 0; j < 8; j++) {
  const t = 33 + j * 0.66 + rand() * 0.24
  air(t, 0.74, 0.45, 0.012, rand() * 0.72, 0.003, 0.67)
  for (let k = 0; k < 8; k++) air(t + 0.16 + 0.15 * rand(), 0.067, 0.104, 0.3, rand() * 0.82, 0.001, 0.064)
}
for (let j = 0; j < 136; j++) {
  const f = 290 + 115 * rand(),
    pace = 6 + rand() * 1.8
  play(
    32.88 + rand() * 0.17,
    6 + rand(),
    0.0068,
    (t) => {
      const a = tau * (f * t + 1.63 * sin(pace * t) - 0.44 * t * t)
      return (sin(a) + 0.48 * sin(2 * a) + 0.16 * sin(3 * a)) * (0.7 + 0.3 * sin(t * 5 + pace))
    },
    rand() * 0.8,
    0.16 + Math.abs(rand()) * 0.46,
    3.5,
  )
}
// Las voces son cortes de los recursos de la partida.
function sample(name, start, at, length, gain, filter) {
  const buf = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-ss',
      String(start),
      '-i',
      'public/' + name + '.mp3',
      '-t',
      String(length),
      '-af',
      filter,
      '-ar',
      '48000',
      '-ac',
      '1',
      '-f',
      'f32le',
      '-',
    ],
    { maxBuffer: 8e6 },
  )
  const data = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4)
  let rms = Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length)
  play(at, data.length / sr, gain / rms, (_, i) => data[i], 0, 0.012, 0.037)
}
const radio = 'highpass=f=175,highpass=f=125,acompressor=threshold=0.1:ratio=3:attack=6:release=95'
// Recortar la pausa entre las dos respuestas sin acelerar las voces.
sample('julio', audioJulio, inicio('movil'), 4.28, 0.17, radio)
sample('julio', 17.485, inicio('movil') + 4.27, 2.715, 0.184, radio)
sample('uruguay', 0, 30.52, 2.48, 0.13, 'highpass=f=185')
const stereo = new Float32Array(n * 2)
for (let i = 0; i < n; i++) {
  const f = clip((n - i) / sr / 0.95)
  stereo[i * 2] = tanh(L[i] * 1.27) * f
  stereo[i * 2 + 1] = tanh(R[i] * 1.27) * f
}
mkdirSync(dir, { recursive: true })
writeFileSync(dir + '/banda.f32', Buffer.from(stereo.buffer))
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-y',
  '-f',
  'f32le',
  '-ar',
  '48000',
  '-ac',
  '2',
  '-i',
  dir + '/banda.f32',
  '-af',
  'loudnorm=I=-14:TP=-1.5:LRA=8',
  '-ar',
  '48000',
  dir + '/banda.wav',
])
