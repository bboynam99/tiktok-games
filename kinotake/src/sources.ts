import { SIDES, type Pair, type ViewerEvent, type ViewerSource } from './model'

const names = ['ひなた','おもち','ポン太','ねこまる','ゆず','そら','あおい','ハル','りんご','さくら',
  'もも','こむぎ','タロウ','のん','うさ吉','くるみ','ナナ','リク','茶々','まめ','やまと','つき','みるく','ぺんた']

export class DemoSource implements ViewerSource {
  private emit?: (event: ViewerEvent) => void
  private next: Pair<number> = [0, 0]
  private wave = 0
  private index = Math.floor(Math.random() * names.length)
  constructor(private commands: Pair<string>) {}

  start(send: (event: ViewerEvent) => void, status: (state: 'demo') => void) {
    status('demo')
    this.emit = send
    return () => { this.emit = undefined }
  }

  // Simulation time keeps the audience in sync when the demo is paused.
  update(time: number) {
    for (const side of SIDES) {
      if (time < this.next[side]) continue
      this.emit?.({ kind: 'chat', text: this.commands[side], name: names[this.index++ % names.length] })
      this.next[side] = Infinity
    }
    if (this.next.every(t => t === Infinity)) {
      const next = time + (this.wave++ === 0 ? 1140 : 1550 + Math.random()*400)
      const offset = (Math.random()-.5)*460
      this.next = [next+offset,next-offset]
    }
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function parseTikFinity(raw: unknown): ViewerEvent | null {
  if (typeof raw !== 'string') return null
  let packet: unknown
  try { packet = JSON.parse(raw) } catch { return null }
  if (!isObject(packet) || packet.event !== 'chat' || !isObject(packet.data)) return null
  const data = packet.data
  if (typeof data.comment !== 'string') return null
  const user = isObject(data.user) ? data.user : {}
  const name = [data.nickname, user.nickname, data.uniqueId, user.uniqueId]
    .find((v): v is string => typeof v === 'string' && !!v.trim())
  return { kind: 'chat', text: data.comment, name: name ?? 'ななし' }
}

export class TikFinitySource implements ViewerSource {
  constructor(private url = 'ws://localhost:21213/') {}
  start(send: Parameters<ViewerSource['start']>[0], status: Parameters<ViewerSource['start']>[1]) {
    let active = true
    let socket: WebSocket | undefined
    let retry: ReturnType<typeof setTimeout> | undefined
    let delay = 1000
    const reconnect = () => {
      if (!active) return
      status('retrying')
      retry = setTimeout(connect, delay)
      delay = Math.min(10000, delay * 2)
    }
    const connect = () => {
      status('connecting')
      try { socket = new WebSocket(this.url) } catch { reconnect(); return }
      socket.onopen = () => {
        if (!active) return
        status('connected')
        delay = 1000
      }
      socket.onmessage = ({ data }) => {
        const event = parseTikFinity(data)
        if (active && event) send(event)
      }
      socket.onclose = reconnect
    }
    connect()
    return () => {
      active = false
      clearTimeout(retry)
      socket?.close()
    }
  }
}
