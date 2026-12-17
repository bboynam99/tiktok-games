// Shared two-team stream game contracts. Adapted from open-block-war
// src/Live/type.ts (IParseDanmuData). See public/open-block-war.LICENSE.txt.
export type Side = 0 | 1
export type Pair<T> = [T, T]
export const SIDES: Pair<Side> = [0, 1]
export const other = (s: Side): Side => s === 0 ? 1 : 0
export const direction = (s: Side) => s === 0 ? 1 : -1
export type Viewer = { id: string; name: string; face?: string }
export type ViewerEvent = Viewer & { kind: 'chat'; text: string; eventId?: string }
export type Connection = 'demo' | 'connecting' | 'connected' | 'retrying'
export interface ViewerSource {
  start(send: (event: ViewerEvent) => void, status: (state: Connection) => void): () => void
}
