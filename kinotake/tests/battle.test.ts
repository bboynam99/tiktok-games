import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../src/battle'
import { Game, STEP } from '../src/game'
import { rules, stream } from '../src/config'
import { byHealth, Round } from '../src/live/round'
import { Audience } from '../src/live/participants'
import type { Pair } from '../src/model'

const commands:Pair<string>=['きのこ','たけのこ']
const msg=(text:string,id='123')=>({kind:'chat' as const,text,id,name:'同じ名前'})

test('spawn, free movement, delayed projectile, hit, knockback and credit',()=>{
  const viewers=new Audience(commands,stream)
  viewers.accept(msg('きのこ'),0)
  const b=new Battle(rules,(user,kind,n)=>viewers.teams[user.side].credit(user,kind,n),()=>.5)
  viewers.drain(b.space,m=>b.spawn(m.side,m))
  const a=b.troops.active[0]
  const target=b.spawn(1)!
  assert.equal(a.record.ownerId,'123')
  assert.equal(a.record.name,'同じ名前')
  assert.equal(a.record.createdAt,0)
  const start=a.x
  a.y+=40
  target.ready=999
  target.hp=rules.damage*2
  for(let i=0;i<300 && !b.shots.active.length;i++) b.step(1/30)
  assert.ok(a.x>start && a.y!==512)
  assert.ok(b.shots.active.length)
  assert.equal(target.hp,8)
  for(let i=0;i<30 && target.hp===8;i++) b.step(1/30)
  assert.ok(target.flash>0 && target.vx>0)
  for(let i=0;i<50 && target.hp>0;i++) b.step(1/30)
  assert.equal(target.hp,0)
  assert.deepEqual(b.count,[1,0])
  assert.equal(b.defeats,1)
  assert.equal(a.record.kills,1)
  assert.equal(viewers.find('123')?.kills,1)
  assert.ok(b.effects.active.some(f=>f.kind==='fall'))
})

test('a recycled target cannot be hit by a projectile meant for an earlier occupant',()=>{
  const b=new Battle(rules,undefined,()=>.5)
  const a=b.spawn(0)!, v=b.spawn(1)!
  a.x=240;v.x=311;a.ready=0;a.scan=0;v.ready=9
  b.step(1/30)
  assert.equal(b.shots.active.length,1)
  v.hp=0
  b.step(1/30)
  const newcomer=b.spawn(1)!
  assert.equal(v,newcomer)
  for(let i=0;i<25;i++) b.step(1/30)
  assert.equal(newcomer.hp,rules.hp)
})

test('an undefended stronghold falls, damage is limited to remaining HP',()=>{
  const audience=new Audience(commands,stream)
  const b=new Battle({...rules,baseHP:[10,9]},(m,k,n)=>audience.teams[m.side].credit(m,k,n),()=>.5)
  audience.accept(msg('きのこ'),0)
  audience.drain(b.space,m=>b.spawn(m.side,m))
  for(let i=0;i<600 && !b.destroyed;i++) b.step(1/30)
  assert.deepEqual(b.hp,[10,0])
  assert.equal(audience.teams[0].mvpUser?.damage,9)
  assert.equal(b.troops.active[0].record.damage,9)
})

test('180 seconds, percentage timeout, ties, five seconds of results',()=>{
  assert.equal(byHealth([20,35],[40,100]),0)
  assert.equal(byHealth([20,50],[40,100]),null)
  assert.equal(byHealth([0,0],[40,100]),null)
  const r=new Round(stream)
  let resets=0
  const advance=(ms:number)=>r.advance(ms,()=>1,()=>resets++)
  advance(179999)
  assert.equal(r.remaining,1)
  advance(1)
  assert.equal(r.winner,1)
  assert.equal(r.reason,'timeout')
  advance(4999)
  assert.equal(r.result,true)
  advance(1)
  assert.equal(resets,1)
  assert.equal(r.remaining,180000)
  assert.equal(r.number,2)
})

test('live only has unowned guards until real input, freezes results and resets membership',()=>{
  const g=new Game(commands,true)
  assert.equal(g.manual(0),false)
  g.restart(1000)
  assert.equal(g.load,0)
  g.advance(50)
  assert.ok(g.battle.troops.active.every(u=>u.record.ownerId===null))
  assert.deepEqual(g.battle.count,[rules.initial,rules.initial])
  assert.equal(g.audience.teams[0].users.size,0)
  g.accept(msg('きのこ'))
  g.advance(STEP)
  g.battle.hp[1]=0
  g.advance(STEP)
  assert.equal(g.round.winner,0)
  assert.equal(g.round.reason,'destroyed')
  assert.equal(g.accept(msg('たけのこ')),false)
  g.advance(4999)
  assert.equal(g.audience.find('123')?.sent,1)
  g.advance(1)
  assert.equal(g.round.number,2)
  assert.equal(g.audience.find('123'),undefined)
  assert.equal(g.accept(msg('たけのこ')),true)
  assert.equal(g.audience.find('123')?.side,1)
})

for (const n of [100,500,1000]) test('sustained battle with '+n+' soldiers and bounded pools',()=>{
  const g=new Game(commands,false)
  g.restart(n)
  let peak=0
  for(let i=0;i<300;i++) {
    g.advance(STEP)
    peak=Math.max(peak,g.battle.shots.active.length)
    assert.equal(g.battle.troops.active.length,n)
    assert.ok(g.battle.effects.active.length<=rules.effects)
    assert.ok(g.battle.troops.active.every(u=>Number.isFinite(u.x+u.y)))
  }
  assert.ok(peak>0 && peak<=rules.missiles)
  assert.ok(g.battle.defeats>0)
  g.restart()
  assert.equal(g.load,0)
  assert.deepEqual(g.battle.count,[rules.initial,rules.initial])
})
