import type { Pair, Side } from '../model'

export function byHealth(hp: Pair<number>, max: Pair<number>): Side|null {
  const difference = hp[0]*max[1]-hp[1]*max[0]
  return difference === 0 ? null : difference>0 ? 0 : 1
}

export class Round {
  number = 1
  elapsed = 0
  result = false
  winner: Side|null = null
  reason: 'destroyed'|'timeout' = 'timeout'

  constructor(private settings: {roundMs:number;resultMs:number}) {}
  get remaining() { return this.result ? 0 : Math.max(0,this.settings.roundMs-this.elapsed) }
  get countdown() { return Math.ceil((this.settings.resultMs-this.elapsed)/1000) }

  finish(winner: Side|null, reason: Round['reason']) {
    if(this.result) return
    this.winner = winner
    this.reason = reason
    this.result = true
    this.elapsed = 0
  }
  reset() {
    this.elapsed = 0
    this.result = false
    this.winner = null
    this.number++
  }
  // Charge wall-clock time separately from the bounded simulation catch-up.
  advance(ms:number, onTimeout:()=>Side|null, onRestart:()=>void) {
    if (!this.result) {
      this.elapsed += ms
      if (this.remaining===0) this.finish(onTimeout(),'timeout')
    } else {
      this.elapsed += ms
      if (this.elapsed>=this.settings.resultMs) {
        this.reset()
        onRestart()
      }
    }
  }
}
