let ctx,
  out,
  engine,
  motor,
  speed,
  rain,
  air,
  pass,
  busy,
  rainPlaying = false,
  lastStep = 0,
  nextHorn = 0
export let audible = false
let paused = false
function syncPlayback() {
  if (!ctx) return
  if (paused || document.hidden) ctx.suspend()
  else ctx.resume()
}
function setPaused(value) {
  if (paused === value) return
  paused = value
  syncPlayback()
}
function level(g, v, t = 0.12) {
  g.gain.setTargetAtTime(v, ctx.currentTime, t)
}
function gain(target = out) {
  let g = ctx.createGain()
  g.gain.value = 0
  g.connect(target)
  return g
}
function noise(buffer, f, q, filter = 'bandpass') {
  let src = ctx.createBufferSource(),
    b = ctx.createBiquadFilter(),
    g = gain()
  b.type = filter
  b.frequency.value = f
  b.Q.value = q
  src.buffer = buffer
  src.loop = true
  src.connect(b)
  b.connect(g)
  src.start(0, Math.random() * 2)
  return g
}
function tone(f, s, v, type = 'sine', end = f) {
  if (!ctx || !audible) return
  let o = ctx.createOscillator(),
    g = gain(),
    t = ctx.currentTime
  o.type = type
  o.frequency.value = f
  o.frequency.exponentialRampToValueAtTime(end, t + s)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(v, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + s)
  o.connect(g)
  o.start(t)
  o.stop(t + s + 0.05)
}
export function horn(v = 0.064) {
  tone(392, 0.39, v, 'sawtooth', 381)
  tone(488, 0.34, v * 0.8, 'triangle', 473)
}
export function ding() {
  tone(670, 1, 0.06)
  setTimeout(() => tone(893, 1, 0.07), 160)
}
export function sound(on) {
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0
    out.connect(ctx.destination)
    document.addEventListener('visibilitychange', syncPlayback)
    let buf = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate),
      d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    rain = noise(buf, 3800, 0.45)
    rain.disconnect()
    air = noise(buf, 118, 0.58, 'lowpass')
    pass = noise(buf, 247, 0.86, 'lowpass')
    busy = noise(buf, 358, 3.9)
    engine = ctx.createOscillator()
    engine.type = 'sawtooth'
    engine.frequency.value = 42
    speed = ctx.createBiquadFilter()
    speed.type = 'lowpass'
    speed.frequency.value = 170
    motor = gain()
    engine.connect(speed)
    speed.connect(motor)
    engine.start()
  }
  syncPlayback()
  level(out, on ? 0.78 : 0, on ? 0.035 : 0.008)
  audible = on
  if (!on) setRain(0)
}
function setRain(amount) {
  const wet = amount > 0.014
  if (wet !== rainPlaying) {
    rain.gain.cancelScheduledValues(ctx.currentTime)
    rain.gain.setValueAtTime(0, ctx.currentTime)
    if (wet) rain.connect(out)
    else {
      rain.disconnect()
      rain.gain.value = 0
    }
    rainPlaying = wet
  }
  if (wet) level(rain, amount * 0.2, 0.07)
}
export function soundState() {
  return { rainPlaying, rainGain: rainPlaying ? rain.gain.value : 0, audible }
}
export function audioStep(p, near, r, t, walk) {
  if (!audible || paused || document.hidden) return
  let k = p.ride ? 0.12 : p.indoors ? 0.23 : 1
  const cabin = p.transit || p.bus
  const duck = peopleSpeaking() ? 0.35 : 1
  k *= duck * (cabin ? 0.49 : 1)
  level(air, (0.048 + near * 0.072) * k)
  level(pass, (0.017 + 0.047 * near) * (0.54 + 0.36 * Math.sin(0.86 * t) + 0.1 * Math.sin(t * 2.7)) * k)
  setRain(r * (p.indoors ? 0.25 : p.ride ? 0.12 : cabin ? 0.39 : p.drive ? 0.67 : 1) * duck)
  level(busy, p.indoors ? 0.095 + 0.02 * Math.sin(7 * t) : 0.004 * k)
  let v = Math.abs(p.transit?.o.speed ?? p.speed)
  level(motor, cabin ? 0.112 : p.drive ? 0.099 : p.ride === 'lift' ? 0.043 : 0)
  engine.frequency.setTargetAtTime(cabin ? 27 + v * 2.7 : p.drive ? 35 + v * 3.9 : 62, ctx.currentTime, 0.08)
  speed.frequency.value = 155 + v * 20
  if (walk && t > lastStep) {
    tone(125, 0.105, 0.057, 'triangle', 43)
    lastStep = t + walk
  }
  if (t > nextHorn) {
    nextHorn = t + 11 + Math.random() * 22
    if (t > 2) horn(0.008 * k)
  }
}
export function thump(volume) {
  if (!audible) return
  tone(137, 0.115, volume, 'triangle', 36)
  tone(84, 0.18, volume * 0.68, 'sine', 26)
}

// The first approach arms a single positional source. Re-arm only after walking away.
export function streetAudio() {
  const interview = peopleSpeaking()
  return {
    ctx,
    out,
    enabled: audible && !interview,
    interview,
    setPaused,
    clearInterviews,
  }
}
const voices = new Map()
function peopleSpeaking() {
  for (const v of voices.values()) if (v.source && ctx.currentTime < v.end) return true
  return false
}
function release(v) {
  if (v.source) {
    level(v.vol, 0, 0.008)
    v.source.stop(paused ? ctx.currentTime : ctx.currentTime + 0.04)
    v.source = null
  }
  v.end = 0
  v.ready = true
  v.until = 0
}
function clearInterviews() {
  // A deliberate return from the agenda is different from lingering on the sidewalk.
  for (const v of voices.values()) release(v)
}
// Cue ranges in seconds from the original broadcasts. Keep the interviewer's
// voice in the recording, but animate the pedestrian only during their replies.
const answers = {
  'alto-guiso': [[0, 3.1]],
  'aguante-lanu': [[0, 1.35]],
  // El vecino de la plaza. El «sí» breve del notero queda entre las dos frases.
  agua: [[0.34, 6.13], [6.68, 7.91]],
  julio: [
    [1.48, 1.96],
    [3.74, 8.5],
    [9.55, 13.17],
    [13.9, 15.52],
    [16, 19.88],
    [20.65, 21.06],
    [22.13, 23.73],
    [25.75, 30.18],
    [31.45, 36.9],
    [38.83, 41.93],
    [43.39, 44.13],
    [47.36, 48.01],
    [51.61, 55.22],
    [57.13, 59.49],
    [60.23, 63.55],
    [64.15, 65.83],
    [67.2, 68],
    [69.19, 70.07],
    [82.25, 86.57],
    [88.18, 91.25],
    [92.07, 92.83],
    [93.54, 94.34],
    [95.05, 97.18],
    [98.72, 99.32],
  ],
  parada: [
    [1.03, 1.59],
    [5.18, 6.96],
    [8.3, 9.51],
    [12.63, 14.07],
    [14.5, 15.42],
    [17.71, 18.89],
    [19.63, 20.62],
    [22.22, 23.66],
    [27.44, 30.74],
    [31.2, 31.56],
    [33.51, 35.08],
    [48.9, 50.52],
    [58.78, 60.69],
    [61.32, 62.82],
    [64.76, 65.54],
    [67.24, 68.71],
  ],
}
export function encounters(p, people, t) {
  if (!ctx) return
  for (const o of people) {
    if (!o.voice) continue
    if (!voices.has(o.voice)) {
      const v = { ready: true, until: 0, pan: ctx.createStereoPanner(), vol: gain() }
      v.pan.connect(v.vol)
      voices.set(o.voice, v)
    }
    const v = voices.get(o.voice),
      x = o.x - p.x,
      z = o.z - p.z,
      d = Math.hypot(x, z)
    if (!v.clip && !v.loading && (!v.retry || t > v.retry)) {
      v.loading = true
      const file = o.voice + '.mp3'
      fetch(window.cityFiles?.[file] || './' + file)
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then((b) => (v.clip = b))
        .catch(() => {
          v.retry = t + 8
        })
        .finally(() => {
          v.loading = false
        })
    }
    if (paused || document.hidden) continue
    if (d > 7.2) v.ready = true
    const visible =
      !p.ride && !p.indoors && !p.drive && !p.transit && !o.alarmed && !o.absent && !o.interrupted && o.fallTime == null
    if (v.source && (!visible || d > 9 || !audible)) {
      release(v)
      if (audible) v.until = t + 12
    }
    if (visible && d < 4.3 && v.ready && audible && v.clip && t >= v.until && !peopleSpeaking()) {
      v.ready = false
      const src = ctx.createBufferSource()
      src.buffer = v.clip
      src.connect(v.pan)
      v.source = src
      v.start = ctx.currentTime
      src.onended = () => {
        if (v.source === src) v.source = null
      }
      src.start()
      o.spoken = (o.spoken || 0) + 1
      v.until = t + v.clip.duration + 12
      v.end = ctx.currentTime + v.clip.duration
    }
    const talking = visible && ctx.currentTime < v.end && d < 8
    const elapsed = ctx.currentTime - v.start
    let power = 0
    if (talking && answers[o.voice].some(([from, to]) => elapsed >= from && elapsed < to)) {
      const samples = v.clip.getChannelData(0),
        offset = Math.floor(elapsed * v.clip.sampleRate)
      for (let i = offset; i < Math.min(samples.length, offset + 1350); i += 6) power += samples[i] ** 2
    }
    o.asking = !!(talking && !answers[o.voice].some(([a, b]) => elapsed >= a - 0.08 && elapsed <= b + 0.08))
    o.interview = !!talking
    o.interviewTime = talking ? elapsed : -1
    o.talk = talking ? (o.talk || 0) * 0.28 + Math.min(1, Math.sqrt(power / 225) * 8) * 0.72 : 0
    if (visible) {
      const aim = o.home[2] + (talking ? 0.074 * Math.sin(2.8 * t) : 0)
      o.a += Math.atan2(Math.sin(aim - o.a), Math.cos(aim - o.a)) * 0.28
    }
    if (v.source)
      level(v.vol, visible ? (1.08 * Math.max(0, Math.min(1, (9 - d) / 6))) / (1 + d * 0.12) : 0, 0.055)
    const yaw = p.a + (p.look || 0)
    v.pan.pan.setTargetAtTime(
      (z * Math.sin(yaw) - x * Math.cos(yaw)) / Math.max(0.3, d),
      ctx.currentTime,
      0.05,
    )
  }
}

// A short filtered texture passes through the same mute and pause path as the street.
export function bite(food) {
  if (!ctx || !audible) return
  const sip=food==='cafe'||food==='soda'
  const samples=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.58),ctx.sampleRate)
  const data=samples.getChannelData(0)
  for(let j=0;j<data.length;j++){
    const t=j/ctx.sampleRate
    const envelope=sip?Math.sin(t/.58*Math.PI)*(.68+.23*Math.sin(77*t)):
      Math.exp(-19*t)+.52*Math.exp(-39*Math.abs(t-.11))+.28*Math.exp(-35*Math.abs(t-.24))
    data[j]=(Math.random()*2-1)*envelope
  }
  const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), g=gain()
  source.buffer=samples
  filter.type='bandpass'
  filter.frequency.value=sip?921:2260
  filter.frequency.exponentialRampToValueAtTime(sip?460:800,ctx.currentTime+.48)
  g.gain.value=sip?.092:.149
  source.connect(filter).connect(g)
  source.start()
}

