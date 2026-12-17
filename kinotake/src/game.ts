import { Battle } from './battle'
import { rules, stream } from './config'
import { Audience } from './live/participants'
import { byHealth, Round } from './live/round'
import { DemoSource } from './live/demo'
import { SIDES, type Pair, type Side, type ViewerEvent } from './model'

export const STEP = 1000/30

export class Game {
  readonly round = new Round(stream)
  readonly audience: Audience
  private demo?: DemoSource
  private accumulator=0
  private manualId=0
  battle: Battle
  load=0
  now=0

  constructor(readonly commands:Pair<string>, readonly live:boolean) {
    this.audience=new Audience(commands,stream)
    this.battle=this.createBattle()
  }

  private createBattle() {
    this.audience.reset()
    const battle = new Battle(rules,(user,kind,amount)=>this.audience.teams[user.side].credit(user,kind,amount))
    battle.garrison(this.load ? this.load/2 : rules.initial)
    this.demo=undefined
    if(!this.live && !this.load) {
      this.demo=new DemoSource(this.commands)
      this.demo.start(event=>this.accept(event),()=>{})
    }
    this.accumulator=0
    return battle
  }

  accept(event:ViewerEvent) {
    return !this.round.result && this.audience.accept(event,this.now)
  }

  manual(side:Side) {
    if(this.live || this.round.result || this.load) return false
    // Each button simulates a different viewer; real viewers always use accept().
    return this.accept({kind:'chat',id:'demo:me:'+side,name:'あなた',text:this.commands[side],
      eventId:'button:'+(++this.manualId)})
  }

  restart(load=0) {
    if(this.live) return
    this.load=load
    this.round.reset()
    this.battle=this.createBattle()
  }

  advance(delta:number) {
    this.now+=delta
    const b=this.battle
    if(!this.round.result) {
      this.demo?.update(this.now)
      this.audience.drain(b.space,member=>b.spawn(member.side,member))
      this.accumulator+=Math.min(250,delta,this.round.remaining)
      while(this.accumulator>=STEP) {
        this.accumulator-=STEP
        b.step(STEP/1000)
        if(this.load) {
          // Isolate sustained render/simulation load from casualties.
          for(const s of SIDES) {
            while(b.count[s]<this.load/2 && b.space>0) b.spawn(s)
            b.hp[s]=rules.baseHP[s]
          }
        }
        if(b.destroyed) {
          this.round.finish(byHealth(b.hp,rules.baseHP),'destroyed')
          return
        }
      }
    }
    this.round.advance(delta,()=>byHealth(b.hp,rules.baseHP),()=>{ this.battle=this.createBattle() })
  }
}
