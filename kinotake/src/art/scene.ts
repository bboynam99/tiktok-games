import { Battle, type Hit, type Rider } from '../battle'
import { direction, RESULT_MS, SIDES, type Connection, type Pair } from '../model'
import { at, box, ink, label, line, numbers, oval, paper, path, rounded, star, style, type Ctx } from './draw'
import { decor, overlay, scores, teamButton, toolbar } from './hud'
import { flags, landscape } from './landscape'
import { cyclist, type Theme } from './theme'

const laneY = [607,689]
const scales = [.81,1.06]

export interface View {
  connection: Connection
  audio: boolean
  paused: boolean
  pressed: Pair<number>
}
interface NamePlate { x: number; y: number; width: number; r: Rider; name: string }

function trail(c: Ctx, t: number, color: string) {
  for (let i=0;i<3;i++) {
    const progress = (t/400+i/3)%1
    const x = -44-progress*46
    const r = 3+progress*6
    const y = 16-progress*progress*23
    c.save()
    c.globalAlpha *= 1-progress
    oval(c,x,y,r,r,'#fff7dc',2,'#bc8754')
    c.restore()
    const offset = Math.sin(7*t/1000+i*3)*6
    line(c,-53+offset,-10-i*15,-76+offset-i*6,-10-i*15,3.6,i===1?color:paper)
  }
}

function hitEffect(c: Ctx, hit: Hit, theme: Theme, time: number) {
  const p = (time-hit.time)/970
  const y = laneY[hit.lane]-74
  const x = Math.max(42,Math.min(498,hit.x))
  const team = theme.teams[hit.side]
  const scale = 1+Math.sin(Math.min(1,p*4)*Math.PI)*.3
  at(c,x,y,scale,()=>{
    c.globalAlpha = Math.min(1,(1-p)*4)
    if (p<.35) {
      const s = 1-p/.35
      star(c,0,0,84*s,'#ff7b1e',4,-.5+p,11)
      star(c,0,0,65*s,'#ffe926',2,p,10)
      star(c,0,0,44*s,'#fffff1',0,.7+p,9)
    }
    for(let i=0;i<9;i++) {
      const r = 25+Math.sqrt(p)*(72+i%4*24)
      const dx = Math.cos(i*2.4)*r, dy = Math.sin(i*2.4)*r*.63 + p*p*70
      if(i%2) star(c,dx,dy,(1-p)*15,'#ffed35',2.4,p*5,5)
      else at(c,dx,dy,1-p,()=>box(c,-5,-7,10,14,2,i%3?team.color:paper,2),i+p*4)
    }
    at(c,0,-15-125*Math.sqrt(p),1,()=>{
      label(c,'+1',0,0,46,ink,11,ink,numbers)
      label(c,'+1',0,-3,46,team.color,6,paper,numbers)
    },-.12)
  })
}

export class Scene {
  private background = document.createElement('canvas')
  private c: Ctx

  constructor(canvas: HTMLCanvasElement, private theme: Theme, demo: boolean) {
    this.c = canvas.getContext('2d', {alpha:false})!
    this.c.scale(2,2)
    style(this.c)
    this.background.width = canvas.width
    this.background.height = canvas.height
    const c = this.background.getContext('2d')!
    c.scale(2,2)
    landscape(c)
    decor(c,theme,demo)
  }

  private rider(r: Rider, t: number) {
    const c = this.c, { x, y } = r.body.position
    const scale = scales[r.lane]
    const team = this.theme.teams[r.side]
    const fallen = r.knockedAt !== undefined
    const age = t - (r.knockedAt ?? t)
    c.save()
    c.globalAlpha = Math.max(0,Math.min(1,(1650-age)/400))
    const radius = Math.max(12,57 + (y+21)*.16)*scale
    oval(c,x,laneY[r.lane]+1,radius,7*scale,'#8e441e44')
    at(c,x,laneY[r.lane]+y*scale,scale,()=>{
      c.scale(direction(r.side),1)
      if(!fallen) trail(c,t,team.color)
      cyclist(c,team,r.pedal,fallen)
    },r.body.angle)
    c.restore()
  }

  private names(riders: Rider[]) {
    const c = this.c
    const plates: NamePlate[] = []
    c.font = '900 17px '+rounded
    for(const r of riders) {
      const { x, y } = r.body.position
      if (x < -5 || x > 545) continue
      const chars = Array.from(r.name)
      let name = r.name
      while (c.measureText(name).width > 103 && chars.length > 1) {
        chars.pop()
        name = chars.join('')+'…'
      }
      const width = c.measureText(name).width+26
      const angle = r.body.angle
      const sx = Math.sin(angle), cy = Math.cos(angle)
      const headX = 10*direction(r.side)*cy+85*sx
      const headY = 10*direction(r.side)*sx-85*cy
      const dx = headY < -20 ? headX*scales[r.lane] : 0
      const px = Math.max(width/2+4,Math.min(536-width/2,x+dx))
      const top = Math.min(headY-46,-22-32*Math.abs(sx))
      let py = Math.max(398,laneY[r.lane]+(y+top)*scales[r.lane]-24)
      const overlaps = () => plates.some(p=>Math.abs(p.x-px)<(p.width+width)/2+4 && Math.abs(p.y-py)<31)
      while (overlaps() && py>429) py -= 32
      if (overlaps()) continue
      plates.push({x:px,y:py,width,r,name})
    }
    for (const {x,y,width,r,name} of plates) {
      const color = this.theme.teams[r.side].dark
      at(c,x,y,1,()=>{
        box(c,-width/2,-14,width,27,12,color,2.6,'#fffceb')
        path(c,'M-6 12L0 19L6 12',color,2.4,'#fffceb')
        label(c,name,0,0,17,'white')
      })
    }
  }

  draw(battle: Battle, view: View) {
    const c = this.c
    c.drawImage(this.background,0,0,540,960)
    toolbar(c,view.connection,battle.round,view.audio,view.paused)
    const pulse: Pair<number> = [0,0]
    for (const h of battle.hits) pulse[h.side] = 1 - (battle.time-h.time)/265
    scores(c,battle.score,battle.remaining,pulse)
    flags(c,this.theme,battle.time)
    c.save()
    c.beginPath()
    c.rect(0,338,540,403)
    c.clip()
    if(!battle.result) {
      const sorted = [...battle.riders].sort((a,b) => a.lane-b.lane)
      for (const r of sorted) this.rider(r,battle.time)
      for (const hit of battle.hits) hitEffect(c,hit,this.theme,battle.time)
      this.names(sorted.reverse().sort((a,b) => Number(a.knockedAt !== undefined) - Number(b.knockedAt !== undefined)))
    }
    c.restore()
    for(const side of SIDES) teamButton(c,this.theme,side,view.pressed[side]>battle.time)
    if (view.paused || battle.result) overlay(c,view.paused,battle.winner,this.theme,(RESULT_MS-battle.intermission)/1000)
  }
}
