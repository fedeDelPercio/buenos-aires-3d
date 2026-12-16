// Run from the repo root with node qa/sonido-v7.mjs. FFmpeg decodes the actual
// local recordings; controllable Web Audio nodes verify scheduling and routing.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { frases } from '../src/frases.js'

const recordings = {}
for (const name of ['calle', 'julio', 'parada']) {
  const bytes = execFileSync(
    'ffmpeg',
    ['-loglevel', 'error', '-i', 'public/' + name + '.mp3', '-ac', '1', '-ar', '24000', '-f', 'f32le', '-'],
    { maxBuffer: 14000000 },
  )
  const data = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4)
  recordings[name] = { duration: data.length / 24000, sampleRate: 24000, getChannelData: () => data, name }
  console.log(name, recordings[name].duration, 'seconds')
}
for (const [start, len] of Object.values(frases)) assert.ok(start + len < recordings.calle.duration + 0.03)
const { promise, resolve } = Promise.withResolvers()
globalThis.window = {}
globalThis.fetch = async (file) => {
  await promise
  return { arrayBuffer: () => recordings[file.slice(2, -4)] }
}
const line = {}
globalThis.document = { querySelector: () => line, addEventListener() {} }
const param = () => ({
  value: 0,
  setTargetAtTime(v) {
    assert.ok(Number.isFinite(v))
    this.value = v
  },
  setValueAtTime(v) {
    this.value = v
  },
  cancelScheduledValues() {},
  exponentialRampToValueAtTime() {},
  linearRampToValueAtTime() {},
})
const starts = []
const node = () => ({
  gain: param(),
  pan: param(),
  frequency: param(),
  Q: param(),
  playbackRate: param(),
  context: ctx,
  connect(n) {
    return (this.next = n)
  },
  disconnect() {},
  start(...params) {
    this.params = params
    // Background horns are oscillators and may start on the same tick as dialogue.
    if (this.buffer) starts.push(this)
  },
  stop() {
    this.stopped = true
  },
})
let ctx
globalThis.AudioContext = class {
  constructor() {
    ctx = this
  }
  currentTime = 0
  sampleRate = 24000
  createBuffer(_, n, rate) {
    const data = new Float32Array(n)
    return { duration: n / rate, getChannelData: () => data }
  }
  createBufferSource = node
  createOscillator = node
  createGain = node
  createBiquadFilter = node
  createStereoPanner = node
  decodeAudioData = (x) => x
  resume() {
    this.active = true
  }
  suspend() {
    this.active = false
  }
}
const audio = await import('../src/audio.js')
const code = readFileSync('src/ambiente.js', 'utf8')
  .replace(/^import .*$/gm, '')
  .replace(/^export /gm, '')
const env = Function(
  'streetAudio',
  'frases',
  'clamp',
  'TAU',
  code + '; return {say,ambience,hush,sounds}',
)(audio.streetAudio, frases, (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), Math.PI * 2)
const actors = ['julio', 'parada'].map((voice, i) => ({ x: 2 + 20 * i, z: 0, home: [0, 0, 0], a: 0, voice }))
const p = { x: 0, z: 0, a: 0, speed: 0 }
let t = 0
const step = (dt = 0, paused = false, loops = {}) => {
  if (!paused) {
    t += dt
    ctx.currentTime = t
  }
  env.ambience(p, { time: t }, loops, paused)
  audio.encounters(p, actors, t)
  audio.audioStep(p, 0, 0, t, 0)
}
const a = { x: 2, z: 0, active: true },
  b = { ...a }
audio.sound(true)
p.x = 0
step()
assert.ok(env.say(a, 'pelea', p, t))
step(9)
assert.equal(actors[0].spoken, undefined)
assert.equal(line.hidden, true)
p.x = -4
resolve()
await new Promise((resolve) => setImmediate(resolve))
step(0.1)
assert.equal(starts.at(-1).buffer.name, 'calle')
assert.ok(starts.at(-1).playbackRate.value > 1)
assert.equal(starts.at(-1).params[1], frases.pelea[0])
assert.ok(!env.say(b, 'tarde', p, t))
step(0.5, true)
assert.equal(ctx.active, false)
step(0.5)
assert.ok(ctx.active && line.textContent === frases.pelea[2])
step(4)
assert.ok(env.say(b, 'tarde', p, t))
step(0.1)
assert.ok(a.talk === 0 && b.talk > 0)
for (const actor of actors) {
  p.x = actor.x - 2
  step(0.1)
  const src = starts.at(-1)
  assert.equal(src.buffer.name, actor.voice)
  assert.ok(src.buffer.duration > (actor.voice === 'julio' ? 99 : 68))
  assert.ok(actor.asking)
  assert.equal(src.next.pan.value, -1)
  p.look = Math.PI
  step(0.2)
  assert.equal(src.next.pan.value, 1)
  p.look = 0
  step(0, true)
  assert.ok(!ctx.active && !src.stopped)
  step(1.3)
  assert.ok(!actor.asking)
  assert.equal(actor.spoken, 1)
  assert.ok(!env.say({ ...a, x: p.x }, 'perros', p, t))
  p.x = actor.x + 11
  step(0.1)
  assert.ok(src.stopped)
  p.x = actor.x - 2
  step(0.1)
  assert.equal(actor.spoken, 1)
  env.hush()
  step(0.1)
  assert.equal(actor.spoken, 2)
  audio.sound(false)
  step(0.1)
  assert.ok(starts.at(-1).stopped)
  audio.sound(true)
  step(0.1)
  assert.equal(actor.spoken, 3)
  env.hush()
}
p.x = -4
step(0.1)
assert.ok(env.say(a, 'turista', p, t))
assert.ok(env.say(a, 'obvio', p, t))
assert.equal(starts.at(-1).params[1], frases.turista[0])
step(5.4)
assert.equal(starts.at(-1).params[1], frases.obvio[0])
env.hush()
for (let i = 0; i < 300 && !env.sounds.get('musico')?.buf; i++)
  await new Promise((done) => setTimeout(done, 10))
for (const [kind, s] of env.sounds) {
  const data = s.buf.getChannelData(0)
  const peak = data.reduce((v, n) => Math.max(v, Math.abs(n)), 0)
  const rms = Math.sqrt(data.reduce((v, n) => v + n * n, 0) / data.length)
  assert.ok(peak < 1 && rms > 0.05 && rms < 0.5)
  const loops = { [kind]: { x: 0, z: 0, speed: 12, a: Math.PI / 2 } }
  step(0.1, false, loops)
  const src = starts.at(-1)
  assert.ok(src.loop && src.buffer === s.buf)
  assert.ok(src.next.next.gain.value > 0)
  if (kind !== 'musico') assert.ok(src.playbackRate.value < 1)
  step(0.1)
  assert.ok(src.stopped)
  console.log(kind, { peak, rms })
}
audio.audioStep(p, 0, 1, t, 0)
assert.ok(audio.soundState().rainPlaying)
step(0.1)
assert.ok(!audio.soundState().rainPlaying)
for (const [food, hz] of [
  ['pizza', 2260],
  ['cafe', 921],
]) {
  const count = starts.length
  audio.bite(food)
  assert.equal(starts.length, count + 1)
  const s = starts.at(-1)
  assert.equal(s.next.frequency.value, hz)
  assert.ok(s.buffer.getChannelData(0).some((x) => Math.abs(x) > 0.1))
  audio.sound(false)
  audio.bite(food)
  assert.equal(starts.length, count + 1)
  audio.sound(true)
}
console.log('OK cold start, cues, panning, pause, travel, mute, event replies, loops and dry weather')
