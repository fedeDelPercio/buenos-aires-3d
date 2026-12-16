import { streetAudio } from './audio.js'
import { frases } from './frases.js'
import { clamp, TAU } from './engine.js'
let bank,
  loading,
  voice,
  retry = 0
const sounds = new Map()
async function generate(ctx, kind) {
  // Split the offline mix into small chunks so the first visit never stalls a frame.
  let deadline = performance.now() + 4
  async function yieldFrame() {
    await new Promise((resolve) => setTimeout(resolve, 0))
    deadline = performance.now() + 4
  }
  const rate = 24000,
    step = kind === 'fiat' ? 0.153 : 0.197
  const b = ctx.createBuffer(1, Math.floor(rate * (kind === 'same' ? 3.2 : step * 128)), rate)
  const data = b.getChannelData(0)
  // A chord repeats many pitches. Render each string once and mix its attacks
  // into the phrase, including the tail crossing the loop boundary.
  const strings = new Map()
  function note(when, n, len, gain, bass = false) {
    const samples = Math.ceil(len * rate)
    let wave = strings.get(n)
    if (!wave || wave.length < samples) {
      wave = new Float32Array(samples)
      strings.set(n, wave)
      const w = (TAU * 440 * 2 ** ((n - 69) / 12)) / rate
      for (const [harmonic, amp, extra] of [
        [1, 1, 0],
        [2.003, 0.52, 0],
        [3.008, 0.27, 0],
        [4, 0.17, 0],
        [6.008, 0.28, 8],
        [9.014, 0.17, 8],
      ]) {
        if (bass && extra) continue
        // A damped oscillator needs only two past samples; no trig per sample.
        const decay = Math.exp(-((bass ? 3.8 : 4.9) + extra) / rate)
        const a = 2 * decay * Math.cos(w * harmonic),
          b = decay * decay
        let y = amp * decay * Math.sin(w * harmonic),
          prev = 0
        for (let i = 1; i < samples; i++) {
          wave[i] += y
          const next = a * y - b * prev
          prev = y
          y = next
        }
      }
    }
    let k = Math.floor(rate * when)
    for (let i = 0; i < samples; i++) {
      data[k] += wave[i] * gain * Math.min(1, (i * 180) / rate, ((samples - i) * 27) / rate)
      if (++k === data.length) k = 0
    }
  }
  if (kind === 'same') {
    let a = 0
    for (let i = 0; i < data.length; i++) {
      if (!(i % 4096) && performance.now() > deadline) await yieldFrame()
      // 2720 whole cycles (including 136 tremolo cycles) for a seamless repeat.
      a += (TAU * (850 - 351 * Math.cos((TAU * i) / data.length))) / rate
      data[i] =
        (0.66 * Math.sin(a) + 0.24 * Math.sin(2 * a) + 0.095 * Math.sin(3 * a)) *
        (0.91 + 0.09 * Math.cos(a / 20))
    }
  } else if (kind === 'fiat') {
    for (let j = 0; j < 128; j++) {
      if (performance.now() > deadline) await yieldFrame()
      const k = j % 16,
        t = j * step
      if ([0, 6, 8, 11].includes(k) || (k === 14 && j % 64 === 62)) {
        note(t, [33, 29, 36, 31][(j >> 4) % 4], 0.46, 0.48, true)
        for (let i = 0; i < 0.28 * rate; i++)
          data[Math.floor(t * rate) + i] +=
            0.64 * Math.exp(-i / 2640) * Math.sin(6.28 * ((48 * i) / rate + 2.82 * (1 - Math.exp(-i / 435))))
      }
      const snare = k === 4 || k === 12
      if (j % 2 === 0 || k === 15)
        for (let i = 0; i < rate * 0.119; i++)
          data[Math.floor(t * rate) + i] +=
            (Math.random() - 0.5) * (snare ? 0.53 : 0.17) * Math.exp(-i / (snare ? 740 : 247))
      if ([2, 5, 10, 14].includes(k))
        note(t, [69, 72, 76, 74, 67, 71, 64, 69][(j >> 1) % 8] + (j >= 64 ? 5 : 0), 0.19, 0.115)
    }
    for (let i = 0; i < data.length; i++) {
      if (!(i % 16384) && performance.now() > deadline) await yieldFrame()
      data[i] /= 1 + 0.36 * Math.abs(data[i])
    }
  } else {
    const chords = [
      [45, 52, 57, 60, 64, 69],
      [41, 48, 53, 57, 60, 65],
      [48, 52, 55, 60, 64, 67],
      [43, 50, 55, 59, 62, 67],
    ]
    for (let j = 0; j < 8; j++) {
      const chord = chords[j % 4]
      for (const [at, vol] of [
        [0, 0.166],
        [3, 0.073],
        [6, 0.126],
        [10, 0.1],
        [13, 0.071],
      ]) {
        if (performance.now() > deadline) await yieldFrame()
        const up = at % 2
        for (let i = up ? 2 : 0; i < 6; i++)
          note(step * (j * 16 + at) + (up ? 5 - i : i) * 0.012, chord[i], 1.2, vol * (i < 2 ? 1 : 0.66))
      }
      for (let i = 0; i < 4; i++)
        note(step * (j * 16 + 2 + i * 4), chord[[4, 5, 3, 4][i]] + (j > 3 ? 12 : 0), 0.8, 0.092)
    }
  }
  return b
}
async function prepare(ctx) {
  for (const kind of ['same', 'fiat', 'musico']) {
    const buf = await generate(ctx, kind)
    sounds.set(kind, { buf })
  }
}
function source(ctx, out, buffer, loop = false) {
  const s = ctx.createBufferSource(),
    g = ctx.createGain(),
    pan = ctx.createStereoPanner()
  s.buffer = buffer
  s.loop = loop
  g.gain.value = 0
  s.connect(pan).connect(g).connect(out)
  return { s, g, pan }
}
function place(v, o, p, gain, radius) {
  const { ctx } = streetAudio(),
    x = o.x - p.x,
    z = o.z - p.z,
    d = Math.hypot(x, z)
  const yaw = p.a + (p.look || 0)
  const pan = clamp((z * Math.sin(yaw) - x * Math.cos(yaw)) / Math.max(1, d), -1, 1)
  v.pan.pan.setTargetAtTime(pan, ctx.currentTime, 0.048)
  v.g.gain.setTargetAtTime(gain * clamp((radius - d) / (0.78 * radius)) ** 1.6, ctx.currentTime, 0.04)
}
function stop(v) {
  if (!v) return
  const now = v.s.context.currentTime
  v.g.gain.setTargetAtTime(0, now, 0.015)
  v.s.stop(now + 0.083)
}
const argument = { pelea: 1.044, tarde: 1.03, bronca: 1.064 }
function speak(v, t) {
  const { ctx, out } = streetAudio()
  const [at, len] = frases[v.key]
  const rate = argument[v.key] || 1
  v.player = source(ctx, out, bank)
  v.start = ctx.currentTime
  if (v.player.s.playbackRate) v.player.s.playbackRate.value = rate
  v.player.s.onended = () => {
    v.until = 0
  }
  v.player.s.start(0, at, len)
  v.until = t + len / rate
}
function mouth(v, ctx, t) {
  // Follow the syllables, including silence between sentences. When playing
  // muted without a sound bank, keep a low-key reading animation.
  if (!v.player || !bank.getChannelData) return 0.39 + 0.24 * Math.sin(t * 21) + 0.091 * Math.sin(t * 11)
  const wave = bank.getChannelData(0)
  const seconds = frases[v.key][0] + (ctx.currentTime - v.start) * (argument[v.key] || 1)
  const start = Math.floor(seconds * bank.sampleRate)
  const end = Math.min(wave.length, start + Math.floor(0.035 * bank.sampleRate))
  let energy = 0,
    count = 0
  for (let i = start; i < end; i += 6) {
    energy += wave[i] ** 2
    count++
  }
  return (v.who.talk || 0) * 0.31 + Math.min(0.68, Math.sqrt(energy / Math.max(1, count)) * 4.3)
}
function clearVoice() {
  if (voice) {
    stop(voice.player)
    voice.who.talk = 0
    voice = null
  }
}
export function say(who, key, p, t) {
  const { enabled, interview } = streetAudio()
  if (!who || who.fallTime != null || Math.hypot(p.x - who.x, p.z - who.z) > 12 || who.interview || interview)
    return false
  if (voice && voice.until > t) {
    if (voice.who !== who) return false
    if (key === voice.key) return true
    // Keep an early interaction response behind the current question.
    if (['obvio', 'oferta', 'listo', 'gracias'].includes(key)) {
      voice.reply = key
      return true
    }
    if (key !== 'empuja') return false
  }
  clearVoice()
  const [, len, txt] = frases[key]
  const waiting = enabled && !bank && t >= retry
  voice = { who, until: waiting ? Infinity : t + len, txt, key }
  if (enabled && bank) speak(voice, t)
  return true
}
export function hush() {
  streetAudio().clearInterviews?.()
  clearVoice()
  for (const v of sounds.values()) {
    if (v.s) {
      stop(v)
      v.s = null
    }
  }
}
export function ambience(p, state, loops, paused) {
  const { ctx, enabled, out, setPaused, interview } = streetAudio()
  setPaused?.(paused)
  const t = state.time
  if (ctx && !loading && t >= retry) {
    loading = fetch(window.cityFiles?.['calle.mp3'] || './calle.mp3')
      .then((r) => r.arrayBuffer())
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((b) => (bank = b))
      .catch(() => {
        loading = null
        retry = state.time + 8
      })
  }
  const line = document.querySelector('#linea')
  if (paused || document.hidden) {
    line.hidden = true
    return
  }
  const mute = p.ride || p.indoors || p.transit
  if (voice) {
    const w = voice.who
    // On a cold connection keep the first line armed until the bank decodes.
    if (!w.active || w.fallTime != null || mute || interview || Math.hypot(w.x - p.x, w.z - p.z) > 14) {
      clearVoice()
    } else if (t >= voice.until) {
      const reply = voice.reply
      clearVoice()
      if (reply) say(w, reply, p, t)
    } else if (!voice.player && enabled && bank) {
      speak(voice, t)
    } else if (voice.until === Infinity) {
      if (!enabled || t < retry) voice.until = t + frases[voice.key][1]
    }
  }
  if (voice && voice.until !== Infinity) {
    const heated = argument[voice.key]
    if (voice.player)
      place(voice.player, voice.who, p, enabled ? (p.drive ? 0.57 : 0.79) * (heated ? 1.33 : 1) : 0, 16)
    voice.who.talk = Math.min(1, (heated ? 1.12 : 1) * mouth(voice, ctx, t))
  }
  const msg = voice?.until === Infinity ? '' : voice?.txt || ''
  if (line.textContent !== msg) line.textContent = msg
  line.hidden = !msg
  if (!ctx) return
  if (!sounds.size && ctx.createBuffer) {
    for (const kind of ['same', 'fiat', 'musico']) sounds.set(kind, {})
    prepare(ctx)
  }
  for (const [kind, radius, level] of [
    ['same', 102, 0.275],
    ['fiat', 57, 0.346],
    ['musico', 29, 0.49],
  ]) {
    const o = loops[kind]
    const audible = o && enabled && !mute && Math.hypot(o.x - p.x, o.z - p.z) < radius
    let v = sounds.get(kind)
    if (!audible) {
      if (kind === 'fiat' && o) o.trackTime = undefined
      if (v?.s) {
        stop(v)
        v.s = null
      }
      continue
    }
    if (!v?.buf) continue
    if (!v.s) {
      const buf = v.buf
      v = { ...source(ctx, out, buf, true), buf }
      v.offset = t % buf.duration
      v.at = ctx.currentTime
      v.s.start(0, v.offset)
      sounds.set(kind, v)
    }
    place(v, o, p, level * (voice ? 0.4 : 1) * (p.drive ? 0.66 : 1), radius)
    if (kind !== 'musico') {
      const d = Math.hypot(o.x - p.x, o.z - p.z)
      const approach = ((p.x - o.x) * Math.sin(o.a) + (p.z - o.z) * Math.cos(o.a)) / Math.max(d, 1)
      if (kind === 'fiat') {
        // Accumulate the Doppler-shifted playhead for the car's suspension.
        const now = ctx.currentTime
        v.offset = (v.offset + (now - v.at) * (v.s.playbackRate.value || 1)) % v.buf.duration
        v.at = now
        o.trackTime = v.offset
      }
      v.s.playbackRate.setTargetAtTime(1 + (approach * o.speed) / 340, ctx.currentTime, 0.08)
    }
  }
}
