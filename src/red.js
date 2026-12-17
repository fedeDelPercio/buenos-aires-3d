import { expand } from '../online/protocol.mjs'
// Small, full snapshots keep reconnects independent of missed packets.
// Use the same endpoint over HTTP when a network blocks the WS upgrade.
export const randomKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')
export function conectar(room, read, receive, status) {
  const token = randomKey(),
    endpoint = '/api/jugar'
  let socket,
    closed = false,
    last = 0,
    tries = 0,
    timer,
    attempt = 0,
    fetching = false,
    backoff = 0,
    failures = 0,
    seen = 0,
    poll = false,
    retry = 0
  const payload = (leave) =>
    JSON.stringify(leave ? { token, room, leave } : { token, room, compact: 1, ...read() })
  function accept(msg) {
    if (closed || !msg || msg.bye || msg.now < seen) return
    if (!msg.error && !msg.players) return
    last = Date.now()
    if (msg.now) seen = msg.now
    receive(expand(msg))
  }
  async function post() {
    if (fetching || closed || Date.now() < backoff) return
    fetching = true
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload(),
        signal: AbortSignal.timeout(4100),
      })
      if (!response.ok) throw Error('No disponible')
      const data = await response.json()
      failures = 0
      if (poll || socket?.readyState !== 1) accept(data)
    } catch {
      backoff = Date.now() + Math.min(8000, 800 * 2 ** Math.min(4, failures++)) + Math.random() * 350
    } finally {
      fetching = false
    }
  }
  function connect() {
    if (closed) return
    const url = new URL(endpoint, location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    attempt = Date.now()
    if (!window.WebSocket) {
      poll = true
      return
    }
    const w = (socket = new WebSocket(url))
    w.onerror = () => {}
    w.onopen = () => {
      if (!closed && w === socket) w.send(payload())
    }
    w.onmessage = (e) => {
      if (w !== socket || closed) return
      poll = false
      tries = failures = backoff = 0
      accept(JSON.parse(e.data))
    }
    w.onclose = () => {
      if (w !== socket || closed) return
      socket = null
      poll = true
      // Spread reconnects when several clients hit a platform timeout together.
      retry = Date.now() + Math.min(60000, 2400 * 2 ** Math.min(5, tries++)) * (0.85 + Math.random() * 0.3)
    }
  }
  function step() {
    if (closed) return
    const now = Date.now()
    if (now - (last || attempt) > 3900) status('Reconectando…')
    if (socket && now - Math.max(last, attempt) > 11000) socket.close()
    if (!socket && retry < now && window.WebSocket) connect()
    if (socket?.readyState === 1) {
      // A full write buffer is congestion, not a reason to open a second stream.
      if (socket.bufferedAmount < 12000) socket.send(payload())
    } else if (poll || now - attempt > 2300) post()
    timer = setTimeout(step, document.hidden ? 850 : poll ? 183 : 87)
  }
  connect()
  step()
  return {
    get transport() {
      return poll ? 'HTTP' : 'WebSocket'
    },
    get lag() {
      return last ? Date.now() - last : 0
    },
    close() {
      if (closed) return
      closed = true
      clearTimeout(timer)
      const body = payload(true)
      if (socket?.readyState === 1) socket.send(body)
      else navigator.sendBeacon?.(endpoint, new Blob([body], { type: 'application/json' }))
      socket?.close()
    },
  }
}
