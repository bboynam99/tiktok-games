import type { ViewerEvent, ViewerSource } from './model'
import { stream } from './config'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}


function first(...values: unknown[]) {
  for(const value of values) {
    if (typeof value==='string' && value.trim() && value.length<=256) return value.trim()
    if (typeof value==='number' && Number.isSafeInteger(value) && value>0) return String(value)
  }
}

export function parseTikFinity(raw: unknown): ViewerEvent | null {
  if (typeof raw !== 'string' || raw.length>131072) return null
  let packet: unknown
  try {
    // Preserve decimal 64-bit IDs in engines with JSON.parse source context.
    packet = JSON.parse(raw, (_key, value, context?: {source?:string}) =>
      typeof value==='number' && !Number.isSafeInteger(value) && context?.source?.match(/^\d+$/)
        ? context.source : value)
  } catch { return null }
  if (!isObject(packet) || packet.event !== 'chat' || !isObject(packet.data)) return null
  const data = packet.data
  if (typeof data.comment !== 'string' || data.comment.length>128) return null
  const user = isObject(data.user) ? data.user : {}
  const uid = first(data.userId, user.userId, user.id, data.userIdStr, user.idStr)
  const sec = first(data.secUid,user.secUid)
  const handle = first(data.uniqueId,user.uniqueId)
  if (!uid && !sec && !handle) return null
  const id = uid ? 'uid:'+uid : sec ? 'sec:'+sec : 'handle:'+handle!.toLowerCase()
  const name = first(data.nickname,user.nickname,handle) ?? 'ななし'
  const common = isObject(data.common) ? data.common : {}
  const eventId = first(data.msgId, data.messageId, common.msgId, packet.msgId, packet.eventId, data.eventId)
  const face = data.profilePictureUrl ?? user.profilePictureUrl
  return { kind:'chat', id:'tiktok:'+id, name, text:data.comment, eventId,
    face: typeof face==='string' && face.length<=2048 ? face : undefined }
}

export class TikFinitySource implements ViewerSource {
  constructor(private url = stream.endpoint) {}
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
