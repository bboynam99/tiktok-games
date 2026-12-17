import { FIELD, type Battle, type Soldier } from '../battle'
import { stream } from '../config'
import type { Game } from '../game'
import { direction, SIDES, type Connection, type Pair, type Side } from '../model'
import { at, box, display, ink, label, line, oval, paper, path, star, style, type Ctx } from './draw'
import { cards, leaderboard, livePrompt, logo, overlay, prompt, teamButton, toolbar } from './hud'
import { fortress, landscape, pennant } from './landscape'
import { ammo, infantry, type Theme } from './theme'

export interface View {
  connection: Connection
  audio: boolean
  paused: boolean
  pressed: Pair<number>
  fps: number
}

function surface(w:number,h:number,paint:(c:Ctx)=>void,res=2) {
  const el=document.createElement('canvas')
  el.width=w*res
  el.height=h*res
  const c=el.getContext('2d')!
  c.scale(res,res)
  style(c)
  paint(c)
  return el
}

function sprite(theme:Theme,s:Side,pose:number) {
  return surface(32,44,c=>{
    c.translate(16,40)
    c.scale(direction(s),1)
    if(pose!==6) oval(c,0,0,7.8,2.5,'#80461d55')
    infantry(c,theme.teams[s],pose)
  })
}

function front(c:Ctx,b:Battle) {
  const curve=new Path2D()
  curve.moveTo(b.front[0],292)
  for(let i=0;i<8;i++) {
    const x=b.front[i], next=b.front[Math.min(7,i+1)]
    curve.quadraticCurveTo(x,314+i*44,(x+next)/2,336+i*44)
  }
  c.save()
  c.strokeStyle='#fffefaaf'
  c.lineWidth=4
  c.setLineDash([10,9])
  c.stroke(curve)
  c.restore()
}

class Avatars {
  private images=new Map<string,HTMLImageElement>()
  get=(url:string)=>{
    if(!stream.avatars || !/^https:\/\/[\w.-]+\.(tiktokcdn(-us)?\.com|tiktokv\.com)\//i.test(url)) return
    let image=this.images.get(url)
    if(!image) {
      if(this.images.size>=24) this.images.delete(this.images.keys().next().value!)
      image=new Image()
      image.referrerPolicy='no-referrer'
      image.crossOrigin='anonymous'
      image.src=url
      this.images.set(url,image)
    }
    if(image.complete && image.naturalWidth) return image
  }
}

export class Scene {
  private c:Ctx
  private bg:HTMLCanvasElement
  private broadcast?:HTMLCanvasElement
  private avatars=new Avatars()
  private sprites:HTMLCanvasElement[][]
  private houses:HTMLCanvasElement[]
  private seeds:HTMLCanvasElement[][]
  private sorted:Soldier[]=[]
  private rank?:HTMLCanvasElement
  private nextRank=0
  private prevResult=false

  constructor(canvas:HTMLCanvasElement,private theme:Theme,live:boolean) {
    this.c=canvas.getContext('2d',{alpha:false})!
    this.c.scale(2,2)
    style(this.c)
    this.bg=surface(540,960,c=>{
      landscape(c)
      if(live) {
        c.save()
        c.beginPath()
        c.rect(0,338,540,622)
        c.clip()
        c.translate(0,100)
        landscape(c)
        prompt(c,false)
        c.restore()
        box(c,0,768,540,192,0,paper)
        livePrompt(c,theme)
      } else {
        prompt(c,false)
        for(const s of SIDES)teamButton(c,theme,s,false)
      }
      logo(c,theme)
    })
    if(live)this.broadcast=surface(540,960,c=>{
      box(c,0,0,540,960,0,'#ffedba')
      for(let x=0;x<545;x+=14)for(let y=0;y<965;y+=14)oval(c,x,y,1.6,1.6,'#f0c471')
      box(c,6,29,486,864,4,ink)
    })
    this.houses=SIDES.map(s=>surface(100,147,c=>at(c,50,125,1,()=>fortress(c,s,theme))))
    this.sprites=SIDES.map(s=>Array.from({length:7},(_,i)=>sprite(theme,s,i)))
    this.seeds=SIDES.map(s=>Array.from({length:12},(_,i)=>surface(24,24,c=>{
      at(c,12,12,1,()=>{
        oval(c,0,0,9,9,'#fffce1de')
        ammo(c,s)
      },Math.PI*i/6)
    })))
  }

  private army(b:Battle) {
    const c=this.c
    const units=b.troops.active
    const scale=Math.min(.98,Math.max(.37,8.9/Math.sqrt(units.length+1)))
    this.sorted.length=units.length
    for(let i=0;i<units.length;i++)this.sorted[i]=units[i]
    this.sorted.sort((a,z)=>a.y-z.y)
    for(const u of this.sorted) {
      const x=u.x,y=u.y
      if(x< -20||x>560||y<235||y>681)continue
      const pose=u.flash>.08?6:u.throwTime>.21?4:u.throwTime>0?5:((b.time*9+u.id)|0)%4
      const z=scale*(.94+(y-305)*.00036)
      if(u.boost>.1 && units.length<190) {
        oval(c,x,y,10*z,4*z,'#fff22b',1.4,'#ff9021')
      }
      c.drawImage(this.sprites[u.side][pose],x-16*z,y-40*z-32*u.flash,32*z,44*z)
      if(u.flash>0) {
        c.fillStyle='#552b28'
        c.fillRect(x-6*z,y-39*z,12*z,2)
        c.fillStyle='#89f849'
        c.fillRect(x-6*z,y-39*z,12*z*u.hp/b.settings.hp,1.4)
      }
    }
    // Small, rotating projectiles follow a parabolic arc above the meadow.
    for(const shot of b.shots.active) {
      const p=shot.age/shot.duration
      const arc=4*p*(1-p)*(16+shot.duration*58)
      const x=shot.x+(shot.tx-shot.x)*p, y=shot.y+(shot.ty-shot.y)*p-arc
      if(x<0||x>540||y<225||y>660)continue
      const w=21*scale
      if(units.length<180)line(c,x,y,x-(shot.tx-shot.x)*.12,y+(1-2*p)*14,3.4,'#fffdf1b0')
      c.drawImage(this.seeds[shot.side][Math.floor(p*12)%12],x-w/2,y-w/2,w,w)
    }
    for(const fx of b.effects.active) {
      const p=fx.age/fx.ttl
      if(fx.kind==='fall') {
        const x=fx.x-direction(fx.side)*p*52*fx.spin
        const y=fx.y-Math.sin(p*Math.PI)*56*fx.spin-11
        c.globalAlpha=Math.min(1,(1-p)*3)
        at(c,x,y,scale,()=>c.drawImage(this.sprites[fx.side][6],-16,-22,32,44),p*8*direction(fx.side))
        c.globalAlpha=1
      } else {
        const r=(1-p)*(fx.kind==='base'?34:12*scale)
        star(c,fx.x,fx.y,r,'#fffc7e',1.3,.5+p,6)
        if(units.length<220) {
          c.fillStyle='#fff'
          c.fillRect(fx.x-14*p,fx.y-10*p,3,3)
          c.fillRect(fx.x+16*p,fx.y+8*p,4,4)
        }
      }
    }
  }

  private messages(b:Battle) {
    const c=this.c
    const placed:{x:number;y:number}[]=[]
    for(let i=b.notices.length-1;i>=0;i--) {
      const n=b.notices[i]
      const p=n.until-b.time
      if(p<=0)continue
      const actor=n.follow?.id===n.id?n.follow:undefined
      const x=n.kill ? (n.side?383:157) : Math.max(60,Math.min(480,actor?.x??n.x))
      let y=(actor?.y??n.y)-72+p*18
      while(placed.some(a=>Math.abs(a.x-x)<111&&Math.abs(a.y-y)<27)) y-=29
      if(y<(b.banner && b.time<b.banner.until?300:258))continue
      placed.push({x,y})
      c.globalAlpha=Math.min(1,p*4)
      const chars=Array.from(n.text)
      const text=chars.length<=7?n.text:chars.slice(0,3).join('')+'…'+chars.slice(-3).join('')
      at(c,x,y,1,()=>{
        box(c,-54,-12,108,24,11,this.theme.teams[n.side].dark,2.3,paper)
        label(c,text,0,0,14,paper)
        if(n.highlight)star(c,-51,-10,8,'#fff343',1.5,.2,5)
      })
      c.globalAlpha=1
    }
    if(b.banner && b.time<b.banner.until) {
      const t=this.theme.teams[b.banner.side]
      label(c,t.command+'軍 '+b.banner.text,270,266,26,t.color,9,ink,display)
      label(c,t.command+'軍 '+b.banner.text,270,266,26,t.color,5,paper,display)
    }
  }

  draw(game:Game,v:View) {
    const c=this.c, b=game.battle
    // Broadcast inset leaves space on the right and bottom for TikTok chrome.
    c.save()
    if(this.broadcast) {
      c.drawImage(this.broadcast,0,0,540,960)
      c.translate(9,32)
      c.scale(.89,.89)
    }
    c.drawImage(this.bg,0,0,540,960)
    toolbar(c,v.connection,game,v.audio,v.paused,v.fps)
    cards(c,this.theme,game)
    c.save()
    if(game.live)c.translate(0,100)
    c.beginPath()
    c.rect(0,238,540,411)
    c.clip()
    front(c,b)
    for(const side of SIDES) {
      const shake=Math.sin(b.time*80)*b.baseFlash[side]*24
      pennant(c,side,this.theme,b.time)
      c.drawImage(this.houses[side],FIELD.home[side]-50+shake,FIELD.mid-122,100,147)
    }
    this.army(b)
    if(!game.round.result)this.messages(b)
    if(v.paused||game.round.result)overlay(c,v.paused,game,this.theme)
    c.restore()
    if(game.load) {
      box(c,0,665,540,126,0,paper)
      label(c,'兵力固定テスト',270,687,25,ink,0,ink,display)
      box(c,38,715,464,62,18,'#ffdb39',3.5)
      label(c,'通常の試合に戻る',270,746,28,ink,0,ink,display)
    }
    for(const s of SIDES) if(v.pressed[s]>game.now)teamButton(c,this.theme,s,true)
    if(!this.rank || game.now>=this.nextRank || game.round.result!==this.prevResult) {
      this.rank ??= surface(540,170,()=>{})
      const ctx=this.rank.getContext('2d')!
      ctx.clearRect(0,0,540,170)
      at(ctx,0,-790,1,()=>leaderboard(ctx,this.theme,game,this.avatars.get))
      this.nextRank=game.now+240
      this.prevResult=game.round.result
    }
    c.drawImage(this.rank,0,790,540,170)
    c.restore()
  }
}
