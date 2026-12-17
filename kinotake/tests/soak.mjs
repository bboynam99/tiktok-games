import assert from 'node:assert/strict'
import { Game, STEP } from '../src/game.ts'
import { rules, stream } from '../src/config.ts'

const hours=Number(process.env.HOURS??2)
const game=new Game(['きのこ','たけのこ'],false)
const mem=[]
let peak=0, deaths=0, received=0
const start=performance.now()
for(let tick=0;tick<hours*108000;tick++){
  if(tick%3===0) {
    const n=tick%300
    if(game.accept({id:'bench:'+n,kind:'chat',name:'test'+n,text:game.commands[n%2],eventId:'id'+tick}))received++
  }
  const b=game.battle
  game.advance(STEP)
  if(b!==game.battle)deaths+=b.defeats
  peak=Math.max(peak,b.troops.active.length)
  if(tick%150===0) {
    assert.equal(b.count[0]+b.count[1],b.troops.active.length)
    assert.ok(b.shots.active.length<=rules.missiles && b.effects.active.length<=rules.effects)
    assert.ok(game.audience.pending<=stream.queueLimit && peak<=rules.capacity)
    assert.ok(b.troops.active.every(u=>Number.isFinite(u.x+u.y+u.hp)))
    for(const team of game.audience.teams)assert.ok(team.top.length<=3)
  }
  if(tick%27000===26999) {
    global.gc?.()
    mem.push(+(process.memoryUsage().heapUsed/1048576).toFixed(2))
  }
}
assert.ok(game.round.number>1)
console.log({hours,round:game.round.number,received,deaths,peak,heapMiBEach15Min:mem,realSeconds:(performance.now()-start)/1e3})
