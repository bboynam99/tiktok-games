import Matter from 'matter-js'
import { direction, other, RESULT_MS, ROUND_MS, SIDES, WIDTH, type Entry, type Pair, type Side } from './model'

const { Bodies, Body, Composite, Engine, Events } = Matter
const STEP = 1000 / 60
const FLOOR = 1
const category = (side: Side, lane: number) => 2 << (lane * 2 + side)

export interface Rider extends Entry {
  body: Matter.Body
  lane: number
  speed: number
  pedal: number
  knockedAt?: number
  stun: number
  wins: number
}
export interface Hit {
  x: number
  lane: number
  side: Side
  time: number
  type: 'knockout' | 'goal'
}

// Both lanes use the same local ground (y = 0). Collision masks separate
// depth planes, so a front wheel never collides with a distant rider.
export class Battle {
  private engine = Engine.create()
  private byBody = new Map<number, Rider>()
  private pairs: [Rider, Rider][] = []
  private accumulator = 0
  private queues: Pair<string[]> = [[], []]
  private nextLane: Pair<number> = [1, 1]
  private ready: Pair<number> = [0, 0]
  private lastTime = 0
  private roundStart = 0
  round = 1
  time = 0
  score: Pair<number> = [0, 0]
  hits: Hit[] = []
  riders: Rider[] = []

  get result() { return this.time - this.roundStart >= ROUND_MS }
  get remaining() { return Math.max(0, ROUND_MS - (this.time - this.roundStart)) }
  get intermission() { return this.time - this.roundStart - ROUND_MS }
  get winner(): Side | null {
    return this.score[0] === this.score[1] ? null : this.score[0] > this.score[1] ? 0 : 1
  }
  constructor(private random = Math.random) {
    this.engine.gravity.y = 1.04
    Composite.add(this.engine.world, Bodies.rectangle(WIDTH / 2, 70, 2000, 140, {
      isStatic: true, collisionFilter: { category: FLOOR },
    }))
    Events.on(this.engine, 'collisionStart', ({ pairs }) => {
      for (const pair of pairs) {
        const a = this.byBody.get(pair.bodyA.parent.id)
        const b = this.byBody.get(pair.bodyB.parent.id)
        if (a && b && a.side !== b.side) this.pairs.push([a, b])
      }
    })
  }

  enter({ side, name }: Entry) {
    this.queues[side].push(name)
    this.launch()
  }

  private launch() {
    if (this.result) return
    for (const side of SIDES) {
      const queue = this.queues[side]
      if (!queue.length || this.ready[side] > this.time) continue
      const lane = this.nextLane[side]
      this.nextLane[side] = 1 - lane
      this.ready[side] = this.time + 440
      const x = this.time === this.roundStart ? 50 : -32
      const start = side === 0 ? x : WIDTH - x
      const speed = 2.06 + this.random() * 0.64
      const body = Body.create({
        parts: [
          Bodies.circle(-32, 0, 21), Bodies.circle(32, 0, 21),
          Bodies.rectangle(0, -23, 57, 44), Bodies.circle(8 * direction(side), -79, 30),
        ],
        friction: 0, restitution: 0.15, frictionAir: 0.004,
        collisionFilter: { category: category(side, lane), mask: FLOOR | category(other(side), lane) },
      })
      // The axle is the local origin for rendering, torque and landings.
      Body.setCentre(body, { x: 0, y: 0 })
      Body.setPosition(body, { x: start, y: -22 })
      Body.setVelocity(body, { x: speed * direction(side), y: 0 })
      const rider: Rider = { side, name: queue.shift()!, lane, speed, body,
        pedal: 0, wins: 0, stun: 0 }
      this.riders.push(rider)
      this.byBody.set(body.id, rider)
      Composite.add(this.engine.world, body)
    }
  }

  private award(rider: Rider, x: number, type: Hit['type']) {
    this.score[rider.side]++
    this.hits.push({ x, type, lane: rider.lane, side: rider.side, time: this.time })
  }

  private collide(a: Rider, b: Rider) {
    // A compound body can have multiple contact pairs in a single tick.
    if (a.knockedAt !== undefined || b.knockedAt !== undefined) return
    const power = (r: Rider) => r.speed + this.random() * 1.25 - r.wins * 0.52 - r.stun * 0.035
    const [win, lose] = power(a) > power(b) ? [a,b] : [b,a]
    const d = direction(win.side)
    this.award(win, (a.body.position.x + b.body.position.x) / 2, 'knockout')
    win.stun = 16
    win.wins++
    Body.setVelocity(win.body, { x: -d * 1.6, y: -2.1 })
    Body.setAngularVelocity(win.body, -d * 0.075)
    lose.knockedAt = this.time
    lose.body.collisionFilter.mask = FLOOR
    lose.body.restitution = 0.52
    lose.body.friction = 0.34
    Body.setVelocity(lose.body, { x: d * (1.4 + this.random() * 2.5), y: -9.8 - this.random() * 3.7 })
    Body.setAngularVelocity(lose.body, d * (0.115 + this.random() * 0.105))
  }

  private remove(r: Rider) {
    Composite.remove(this.engine.world, r.body)
    this.byBody.delete(r.body.id)
  }

  private tick() {
    this.launch()
    for (const r of this.riders) {
      const b = r.body
      r.pedal += b.velocity.x * direction(r.side) * 0.048
      if (r.knockedAt !== undefined) continue
      // Active riders balance and pedal. Knocked-out riders are free bodies.
      const speed = r.stun > 0 ? 0 : r.speed * direction(r.side)
      if (r.stun > 0) r.stun--
      Body.setVelocity(b, { x: b.velocity.x + (speed - b.velocity.x) * 0.24, y: b.velocity.y })
      Body.setAngularVelocity(b, b.angularVelocity * 0.58 - b.angle * 0.16)
    }
    Engine.update(this.engine, STEP)
    for (const [a,b] of this.pairs) this.collide(a,b)
    this.pairs.length = 0
    this.riders = this.riders.filter(r => {
      const x = r.body.position.x
      if (r.knockedAt !== undefined) {
        if (this.time - r.knockedAt < 1650 && x > -125 && x < WIDTH + 125) return true
      } else {
        if (r.side === 0 ? x < WIDTH + 12 : x > -12) return true
        this.award(r, r.side === 0 ? WIDTH - 74 : 74, 'goal')
      }
      this.remove(r)
      return false
    })
  }

  // Absolute elapsed time determines the round, independent of frame rate.
  // Bound catch-up after suspended tabs to avoid minutes of physics backlog.
  advance(elapsedMs: number) {
    this.time = Math.max(this.time, elapsedMs)
    const cycle = ROUND_MS + RESULT_MS
    const skipped = Math.floor((this.time - this.roundStart) / cycle)
    if (skipped > 0) {
      this.round += skipped
      this.roundStart += cycle * skipped
      this.score = [0, 0]
      this.hits = []
      this.riders.forEach(r => this.remove(r))
      this.riders = []
      Engine.clear(this.engine)
      this.nextLane = [1,1]
      this.ready = [0,0]
      this.lastTime = this.roundStart
      this.accumulator = 0
    }
    this.hits = this.hits.filter(h => this.time - h.time < 970)
    this.accumulator += Math.min(250, this.time - this.lastTime)
    this.lastTime = this.time
    if (this.result) return
    while (this.accumulator >= STEP) {
      this.tick()
      this.accumulator -= STEP
    }
  }
}
