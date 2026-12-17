import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Battle } from '../src/battle'
import { RESULT_MS, ROUND_MS } from '../src/model'
import { DemoSource } from '../src/sources'

function advanceTo(b: Battle, end: number) {
  for(let ms=b.time+16; ms<end; ms+=16) b.advance(ms)
  b.advance(end)
}

test('a collision near midfield scores once and produces a tumbling rider', () => {
  const b = new Battle(() => .5)
  b.enter({side:0,name:'赤'})
  b.enter({side:1,name:'緑'})
  advanceTo(b,1550)
  assert.equal(b.hits.length,1)
  assert.equal(b.hits[0].type,'knockout')
  assert.ok(Math.abs(b.hits[0].x-270)<4)
  const loser = b.riders.find(r=>r.knockedAt !== undefined)!
  assert.ok(loser.body.position.y < -80)
  assert.ok(Math.abs(loser.body.angle) > .5)
  assert.equal(b.score[1-loser.side],1)
  advanceTo(b,3200)
  assert.equal(b.riders.length,1)
  assert.equal(b.score[0]+b.score[1],1)
  advanceTo(b,5200)
  assert.equal(b.riders.length,0)
  assert.equal(b.score[0]+b.score[1],2)
})

test('bursts queue per side in order, and goals count once per rider', () => {
  const b = new Battle(() => .5)
  for (const name of ['1','2','3','4']) b.enter({side:0,name})
  assert.equal(b.riders.length,1)
  advanceTo(b,1600)
  assert.deepEqual(b.riders.map(r=>r.name),['1','2','3','4'])
  assert.deepEqual(b.riders.map(r=>r.lane),[1,0,1,0])
  advanceTo(b,7000)
  assert.deepEqual(b.score,[4,0])
  assert.equal(b.winner,0)
  assert.equal(b.riders.length,0)
})

test('60 s cutoff, frozen result, next round with intermission entries', () => {
  const b = new Battle()
  b.enter({side:1,name:'青'})
  advanceTo(b,5800)
  b.advance(ROUND_MS-1)
  assert.equal(b.remaining,1)
  assert.equal(b.result,false)
  b.advance(ROUND_MS)
  b.enter({side:0,name:'次'})
  assert.equal(b.result,true)
  assert.equal(b.remaining,0)
  assert.equal(b.winner,1)
  b.advance(ROUND_MS+RESULT_MS-1)
  assert.equal(b.riders.length,0)
  b.advance(ROUND_MS+RESULT_MS+20)
  assert.equal(b.round,2)
  assert.equal(b.result,false)
  assert.equal(b.remaining,ROUND_MS-20)
  assert.deepEqual(b.score,[0,0])
  assert.equal(b.riders[0].name,'次')
  b.advance(ROUND_MS*2+RESULT_MS)
  assert.equal(b.result,true)
  assert.equal(b.winner,null)
})

test('fixed physics and wall clock remain stable over multiple matches', () => {
  const b = new Battle()
  const source = new DemoSource(['A','B'])
  const stop = source.start(e=>b.enter({side:e.text==='A'?0:1,name:e.name}),()=>{})
  const scores: number[] = []
  let previous = false
  for(let time=0;time<195000;time+=33) {
    b.advance(time)
    if(!b.result) source.update(time)
    if(b.result&&!previous) scores.push(b.score[0]+b.score[1])
    previous = b.result
    assert.ok(b.riders.length < 20)
    assert.ok(b.riders.every(r=>Number.isFinite(r.body.position.x+r.body.position.y+r.body.angle)))
  }
  stop()
  assert.equal(b.round,4)
  assert.equal(scores.length,3)
  assert.ok(scores.every(n=>n>12))
})
