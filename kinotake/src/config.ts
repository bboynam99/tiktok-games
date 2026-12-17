import type { Pair } from './model'

// Stream settings are independent of the battlefield and its renderer.
export const stream = {
  endpoint: 'ws://localhost:21213/',
  cooldownMs: 1000,
  queueLimit: 2048,
  batch: 48,
  historyLimit: 32768,
  roundMs: 180_000,
  resultMs: 5000,
  avatars: true,
}

export const rules = {
  baseHP: [900,900] as Pair<number>,
  initial: 40, // neutral garrison on each side, no synthetic viewers
  capacity: 1000,
  missiles: 1200,
  effects: 200,
  hp: 28,
  damage: 4,
  speed: 49,
  range: 94,
  interval: 1.05, // seconds
}
