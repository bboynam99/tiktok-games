import { direction, other, SIDES, type Pair, type Side } from './model'
import { rules } from './config'
import type { Member } from './live/participants'

export const FIELD = { top:305, bottom:639, home:[42,498], mid:472 }
const CELL = 26, COLS = 22, ROWS = 26
const sq = (x:number) => x*x
const clamp = (x:number, a:number, b:number) => Math.max(a,Math.min(b,x))

interface RecordOfService {
  owner?: Member
  ownerId: string | null
  name: string
  createdAt: number
  kills: number
  damage: number
}

export class Soldier {
  id=0
  x=0; y=0; vx=0; vy=0
  side:Side=0
  hp=0; attack=0; speed=0; range=0; interval=0
  ready=0; scan=0; flash=0; throwTime=0; boost=0; spreadY=0
  target?: Soldier
  record!: RecordOfService
  next=-1
}

export class Shot {
  side:Side=0
  x=0; y=0; tx=0; ty=0; age=0; duration=0; power=0
  target?: Soldier
  targetId=0
  record!: RecordOfService
}

export class Effect {
  kind: 'hit'|'fall'|'base' = 'hit'
  side:Side=0
  x=0; y=0; age=0; ttl=0; spin=0
}

export type Notice = {text:string; side:Side; x:number; y:number; until:number; highlight:boolean; follow?:Soldier; id:number; kill:boolean}

class Pool<T> {
  active:T[] = []
  private free:T[] = []
  constructor(private capacity:number,private factory:()=>T) {}
  take() {
    if(this.active.length>=this.capacity) return
    const item = this.free.pop() ?? this.factory()
    this.active.push(item)
    return item
  }
  release(i:number) {
    this.free.push(this.active[i])
    const last = this.active.pop()!
    if(i<this.active.length) this.active[i]=last
  }
}

export class Battle {
  readonly troops: Pool<Soldier>
  readonly shots: Pool<Shot>
  readonly effects: Pool<Effect>
  readonly count: Pair<number> = [0,0]
  readonly hp: Pair<number>
  readonly baseFlash = [0,0]
  readonly notices: Notice[] = []
  readonly front = new Float32Array(8).fill(270)
  private grid = new Int32Array(COLS*ROWS)
  private serial = 0
  private frontTimer=0
  private minX = new Float32Array(8)
  private maxX = new Float32Array(8)
  private spacing=18
  private lastLeader: Side|null = null
  private rally = [0,0]
  private rallyUntil = [0,0]
  banner?: {side:Side; text:string; until:number}
  time=0
  defeats=0
  constructor(readonly settings=rules,
    private credit:(owner:Member,kind:'kills'|'damage',amount:number)=>void=()=>{},
    private random=Math.random) {
    this.hp=[...settings.baseHP]
    this.troops=new Pool(settings.capacity,()=>new Soldier())
    this.shots=new Pool(settings.missiles,()=>new Shot())
    this.effects=new Pool(settings.effects,()=>new Effect())
  }

  get space() { return this.settings.capacity-this.troops.active.length }
  get destroyed() { return this.hp[0]<=0 || this.hp[1]<=0 }

  garrison(size:number) {
    // Mirrored staggered deployment. Initial soldiers have no viewer identity.
    const rows = Math.ceil(Math.sqrt(size*2.3)), cols = Math.ceil(size/rows)
    for(let i=0;i<size;i++) {
      const dx=66+((Math.floor(i/rows)+.5)/cols)*161+this.random()*12
      const y=FIELD.top+((i%rows)+.18+this.random()*.64)/rows*(FIELD.bottom-FIELD.top)
      for(const s of SIDES) {
        const u = this.spawn(s)
        if (u) {
          u.x = s ? 540-dx : dx
          u.y = y
          u.spreadY = (y-FIELD.mid)*.84
        }
      }
    }
  }

  spawn(side:Side,owner?:Member) {
    const u=this.troops.take()
    if(!u) return
    const d=direction(side), rand=this.random
    const cfg=this.settings
    this.count[side]++
    u.id=++this.serial
    u.side=side
    u.record={owner, ownerId:owner?.id ?? null, name:owner?.name ?? '',createdAt:this.time,kills:0,damage:0}
    u.spreadY=(rand()-.5)*321
    u.x=FIELD.home[side]+d*(12+rand()*34)
    u.y=FIELD.mid+u.spreadY*.76+(rand()-.5)*34
    u.vx=0; u.vy=0
    u.hp=cfg.hp
    u.attack=cfg.damage
    u.speed=cfg.speed*(.85+rand()*.3)
    u.range=cfg.range*(.74+rand()*.62)
    u.interval=cfg.interval*(.88+rand()*.24)
    u.scan=rand()*.14
    u.target=undefined
    u.ready=.1+rand()*.54
    u.flash=u.throwTime=u.boost=0
    if(owner) {
      u.boost=1.3
      this.notice(owner.name+' +1',u,false)
      if(this.time>=this.rallyUntil[side]) {
        this.rally[side]=0
        this.rallyUntil[side]=this.time+.65
      }
      if(++this.rally[side]===12 && (!this.banner || this.banner.until<this.time)) {
        this.banner={side,text:'大増援！',until:this.time+1.45}
      }
    }
    return u
  }

  private notice(text:string,u:Soldier,kill:boolean,side=u.side) {
    const priority = !!u.record.ownerId?.startsWith('demo:me:') || kill
    if(kill && this.notices.some(n=>n.kill && n.side===side && n.until>this.time+.35))return
    if (!priority && u.record.ownerId?.startsWith('demo:') && this.notices.some(n=>n.side===side && !n.highlight && n.until>this.time+.68)) return
    if(this.notices.length===6) {
      const skip=this.notices.findIndex(n=>!n.highlight)
      this.notices.splice(skip<0?0:skip,1)
    }
    this.notices.push({text,side,x:u.x,y:u.y,until:this.time+1.18,highlight:priority,follow:kill?undefined:u,id:u.id,kill})
  }

  private index() {
    this.grid.fill(-1)
    const units=this.troops.active
    this.spacing=clamp(310/Math.sqrt(units.length+1),13.8,26)
    for(let i=0;i<units.length;i++) {
      const u=units[i]
      const cell=(u.y/CELL|0)*COLS+(u.x/CELL|0)
      u.next=this.grid[cell]
      this.grid[cell]=i
    }
  }

  private steer(u:Soldier,dt:number) {
    const d=direction(u.side), units=this.troops.active
    u.scan-=dt
    const searching=u.scan<=0
    const cx=(u.x/CELL)|0, cy=(u.y/CELL)|0
    const reach=searching? Math.ceil((u.range+32)/CELL) : 1
    let best=sq(u.range+32), pushX=0, pushY=0
    if(searching) {u.scan=.15+(u.id%7)*.014; u.target=undefined}
    const r=this.spacing
    for(let row=Math.max(0,cy-reach);row<=Math.min(ROWS-1,cy+reach);row++) {
      for (let col=Math.max(0,cx-reach);col<=Math.min(COLS-1,cx+reach);col++) {
        let i=this.grid[row*COLS+col]
        while(i!==-1) {
          const v=units[i]
          i=v.next
          if(v===u || v.hp<=0) continue
          const dx=u.x-v.x, dy=u.y-v.y, dist=dx*dx+dy*dy
          if(searching && v.side!==u.side && dist<best) {best=dist;u.target=v}
          if(dist<r*r && dist>0) {
            const force=(r/Math.sqrt(dist)-1)*(units.length>200?12.5:7.3)
            pushX+=dx*force
            pushY+=dy*force
          }
        }
      }
    }

    // An advancing soldier spreads out across the meadow. Near the enemy
    // gate it converges on the base unless a defender intercepts it.
    const home=FIELD.home[other(u.side)]
    const target=u.target && u.target.hp>0 && u.target.side!==u.side ? u.target : undefined
    const dx=(target?.x??home)-u.x, dy=(target?.y??FIELD.mid)-u.y
    const dist=Math.hypot(dx,dy)
    const range=target?u.range:u.range+19
    const canFire=dist<=range
    const standOff=.75+.16*Math.sin(u.id*4.91+this.time*.8)
    const advance=canFire ? clamp((dist/range-standOff)*2.4,-.43,.53) : 1
    const travelY=target || Math.abs(dx)<142 ? dy : dy + u.spreadY
    const length=Math.max(1,Math.hypot(dx,travelY))
    const phase=this.time*2.3+u.id*7.47
    const speed=u.speed*advance
    const vx=dx/length*speed+pushX
    const vy=travelY/length*speed+pushY+Math.sin(phase)*(canFire?19:11)
    u.vx+=(vx-u.vx)*Math.min(1,dt*10)
    u.vy+=(vy-u.vy)*Math.min(1,dt*10)
    u.x=clamp(u.x+u.vx*dt,27,513)
    u.y=clamp(u.y+u.vy*dt,FIELD.top,FIELD.bottom)
    u.ready-=dt
    u.flash=Math.max(0,u.flash-dt)
    u.throwTime=Math.max(0,u.throwTime-dt)
    u.boost=Math.max(0,u.boost-dt)
    if(canFire && u.ready<=0) {
      const shot=this.shots.take()
      if(!shot) return
      u.ready=u.interval
      u.throwTime=.32
      shot.side=u.side
      shot.x=u.x+d*4; shot.y=u.y-14
      shot.tx=target?.x??home
      shot.ty=(target?.y??FIELD.mid)-(target?9:26)
      shot.age=0; shot.duration=.24+dist*.0024
      shot.power=u.attack
      shot.target=target
      shot.targetId=target?.id??0
      shot.record=u.record
    }
  }

  private fx(kind: Effect['kind'],side:Side,x:number,y:number) {
    const fx=this.effects.take()
    if(!fx) return
    fx.kind=kind; fx.side=side; fx.x=x; fx.y=y
    fx.age=0; fx.ttl=kind==='fall'?.66:.27
    fx.spin=((this.serial+this.defeats)%5)*.15+.7
  }

  private impact(shot:Shot) {
    const {target,side,record,power}=shot
    if(target) {
      // A projectile never damages a new occupant of a recycled pool slot.
      if(target.id!==shot.targetId || target.hp<=0) return
      target.hp=Math.max(0,target.hp-power)
      target.vx+=direction(side)*56
      target.flash=.17
      if(target.hp===0) {
        this.defeats++
        this.fx('fall',target.side,target.x,target.y)
        record.kills++
        if(record.owner) {
          this.credit(record.owner,'kills',1)
          this.notice(record.name+' 撃破！',target,true,side)
          const hero=this.troops.active.find(u=>u.record===record)
          if(hero) hero.boost=.88
        }
      } else this.fx('hit',side,target.x,target.y-12)
    } else {
      const enemy=other(side)
      const amount=Math.min(this.hp[enemy],power)
      this.hp[enemy]-=amount
      record.damage+=amount
      if(record.owner) this.credit(record.owner,'damage',amount)
      this.baseFlash[enemy]=.16
      this.fx('base',side,shot.tx,shot.ty)
      const lead=this.hp[0]*this.settings.baseHP[1]-this.hp[1]*this.settings.baseHP[0]
      if(lead!==0) {
        const leader:Side=lead>0?0:1
        if(leader!==this.lastLeader) {
          this.banner={side:leader,text:this.lastLeader===null?'本陣に一撃！':'逆転！',until:this.time+1.8}
          this.lastLeader=leader
        }
      }
    }
  }

  private updateFront(dt:number) {
    this.frontTimer-=dt
    if(this.frontTimer>0) return
    this.frontTimer=.1
    this.minX.fill(498); this.maxX.fill(42)
    for(const u of this.troops.active) {
      const band=Math.min(7,Math.floor((u.y-FIELD.top)*8/(FIELD.bottom-FIELD.top)))
      if(u.side===0) this.maxX[band]=Math.max(this.maxX[band],u.x)
      else this.minX[band]=Math.min(this.minX[band],u.x)
    }
    for(let i=0;i<8;i++) {
      this.front[i]+=(.5*(this.minX[i]+this.maxX[i])-this.front[i])*.18
    }
  }

  step(dt:number) {
    this.time+=dt
    for(const s of SIDES) this.baseFlash[s]=Math.max(0,this.baseFlash[s]-dt)
    while(this.notices[0]?.until<this.time) this.notices.shift()
    for(let i=this.effects.active.length-1;i>=0;i--) {
      const fx=this.effects.active[i]
      if((fx.age+=dt)>=fx.ttl) this.effects.release(i)
    }
    this.index()
    for(const u of this.troops.active) this.steer(u,dt)
    for(let i=this.shots.active.length-1;i>=0;i--) {
      const shot=this.shots.active[i]
      if(shot.target?.id===shot.targetId && shot.target.hp>0) {
        shot.tx=shot.target.x
        shot.ty=shot.target.y-9
      }
      if((shot.age+=dt)>=shot.duration) {
        this.impact(shot)
        this.shots.release(i)
      }
    }
    for(let i=this.troops.active.length-1;i>=0;i--) {
      const u=this.troops.active[i]
      if(u.hp<=0) { this.count[u.side]--; this.troops.release(i) }
    }
    this.updateFront(dt)
  }
}
