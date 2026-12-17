export type Side = 0 | 1
export type Pair<T> = [T, T]
export type Entry = { side: Side; name: string }
export type ViewerEvent = { kind: 'chat'; text: string; name: string }
export type Connection = 'demo' | 'connecting' | 'connected' | 'retrying'
export interface ViewerSource {
  start(send: (event: ViewerEvent) => void, status: (state: Connection) => void): () => void
}
export const SIDES: Pair<Side> = [0, 1]
export const other = (s: Side): Side => s === 0 ? 1 : 0
export const direction = (s: Side) => s === 0 ? 1 : -1
export const WIDTH = 540
export const HEIGHT = 960
export const ROUND_MS = 60000
export const RESULT_MS = 4500

// Text commands and platform events stay outside the physics engine.
export function toEntry(event: ViewerEvent, commands: Pair<string>): Entry | null {
  const word = event.text.normalize('NFKC').trim()
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96))
  const side = SIDES.find(i => word === commands[i])
  if (side === undefined) return null
  const name = event.name.replace(/[\p{Cc}\p{Bidi_Control}]/gu, '').trim()
  return { side, name: Array.from(name).slice(0, 40).join('') || 'ななし' }
}
