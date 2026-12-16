import { audible, streetAudio } from './audio.js'
const cache = new Map(),
  channels = new Map()
function clip(id, ctx) {
  const name = id + '.mp3'
  if (!cache.has(id))
    cache.set(
      id,
      fetch(window.cityFiles?.[name] || './' + name)
        .then((r) => r.arrayBuffer())
        .then((a) => ctx.decodeAudioData(a))
        .catch(() => {
          cache.delete(id)
          return null
        }),
    )
  return cache.get(id)
}
export function stopVoice(channel = 'subte') {
  const old = channels.get(channel)
  old?.node?.stop()
  channels.delete(channel)
}
export async function voice(id, channel = 'subte', volume = 0.8) {
  stopVoice(channel)
  const { ctx, out } = streetAudio()
  if (!ctx || !audible || !id) return
  const current = {}
  channels.set(channel, current)
  const audio = await clip(id, ctx)
  if (!audio || !audible || current !== channels.get(channel)) return
  const node = (current.node = ctx.createBufferSource()),
    g = ctx.createGain()
  g.gain.value = volume
  node.buffer = audio
  node.connect(g).connect(out)
  node.start()
  node.onended = () => {
    if (channels.get(channel) === current) channels.delete(channel)
  }
}
export function wallet(toast) {
  const node = document.getElementById('saldo')
  const fmt = new Intl.NumberFormat('es-AR')
  let balance = 30000
  try {
    const n = localStorage.getItem('ba.pesos')
    if (n !== null && Number.isSafeInteger(+n) && +n >= 0) balance = +n
  } catch {}
  let timer
  function update(delta) {
    node.querySelector('b').textContent = '$ ' + fmt.format(balance)
    if (delta) {
      try {
        localStorage.setItem('ba.pesos', String(balance))
      } catch {}
      const diff = node.querySelector('i')
      diff.textContent = (delta > 0 ? '+' : '−') + ' $' + fmt.format(Math.abs(delta))
      diff.style.color = delta > 0 ? '#a3ffc6' : '#ffda8c'
      clearTimeout(timer)
      timer = setTimeout(() => (diff.textContent = ''), 2900)
    }
  }
  update(0)
  function spend(value) {
    const cost = Math.round(value)
    if (!Number.isSafeInteger(cost) || cost < 0) return false
    if (cost > balance) {
      toast('Saldo insuficiente · Ganá pesos con el taxi en el mapa (M)')
      return false
    }
    balance -= cost
    update(-cost)
    return true
  }
  return {
    spend,
    earn(n) {
      if (n > 0 && Number.isSafeInteger(Math.round(n))) {
        balance += Math.round(n)
        update(Math.round(n))
      }
    },
    get balance() {
      return balance
    },
  }
}
