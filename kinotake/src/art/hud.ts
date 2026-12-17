import { stream } from '../config'
import type { Game } from '../game'
import { SIDES, type Connection, type Side } from '../model'
import type { Theme } from './theme'
import { at, box, display, gradient, ink, label, line, numbers, oval, paper, path, star, type Ctx } from './draw'

export function logo(c:Ctx, theme:Theme) {
  const [red,green]=theme.teams
  const top=red.command+'・'+green.command
  const letters=Array.from(top+theme.title)
  const size=Math.min(38,431/letters.length)
  for(const [width,dy,color] of [[13,3,ink],[12,0,paper],[7,2,ink],[6,0,ink],[0,0,ink]] as const) {
    letters.forEach((l,i)=>{
      const pos=i-(letters.length-1)/2
      const x=268+pos*size*1.08
      const team=i<red.command.length?red:green
      at(c,x,84+pos*pos*.26+dy,1,()=>{
        const gold=i>=top.length||l==='・'
        label(c,l,0,0,size*(gold?1.01:.96),gold?gradient(c,-18,19,'#fff74e','#ffab12'):gradient(c,-18,17,team.bright,team.color),width,color,display)
      },pos*.016)
    })
  }
  for(const x of [19,521]) star(c,x,91,11,'#fff24d',2.5)
}

export function cards(c:Ctx,theme:Theme,game:Game) {
  const battle=game.battle
  for(const side of SIDES) {
    const team=theme.teams[side]
    const hp=battle.hp[side]
    const left=side?319:13
    const width=208
    const frac=hp/battle.settings.baseHP[side]
    at(c,left,130,1,()=>{
      box(c,0,4,width,91,18,ink,4)
      box(c,0,0,width,91,18,paper,4)
      box(c,2,2,width-4,46,16,team.color)
      box(c,2,24,width-4,19,0,team.color)
      label(c,team.command+'軍',side?84:126,23,25,paper,3,team.dark,display)
      at(c,side?179:29,19,.7,()=>team.head(c,'happy'),side?.12:-.12)
      box(c,9,46,190,21,10,'#493434')
      if(frac>0) {
        const fill=frac<.25?'#ff941f':team.color
        box(c,12,49,184*frac,15,7,fill)
        box(c,14,50,180*frac,4,2,'#ffffff60')
      }
      label(c,'HP '+hp,104,57,16,'white',3,ink,numbers)
      label(c,'兵力',73,79,16,ink)
      label(c,String(battle.count[side]),121,80,24,team.dark,0,ink,numbers)
    })
  }
  const total=Math.ceil(game.round.remaining/1000)
  at(c,270,177,1,()=>{
    oval(c,0,4,56,56,ink,4)
    oval(c,0,0,56,56,paper,4)
    oval(c,0,0,49,49,null,5,'#edd4ac')
    c.beginPath()
    c.arc(0,0,49,-Math.PI/2,-Math.PI/2+Math.PI*2*game.round.remaining/stream.roundMs)
    c.lineWidth=5
    c.strokeStyle=total<=20?'#ff3825':'#ffb113'
    c.stroke()
    label(c,'のこり',0,-21,15,'#825735')
    label(c,Math.floor(total/60)+':'+String(total%60).padStart(2,'0'),0,9,37,total<=20?'#eb392c':ink,0,ink,numbers)
  })
}

export function toolbar(c:Ctx,connection:Connection,game:Game,audio:boolean,paused:boolean,fps:number) {
  const [name,color]={
    demo:['DEMO','#ffdb2d'],connected:['WS 接続済','#83ef3b'],
    connecting:['WS 接続中','#fcaf24'],retrying:['WS 再接続','#ff784c']
  }[connection]
  box(c,16,15,124,36,18,ink)
  oval(c,33,33,6,6,color)
  label(c,name,game.live?86:76,34,game.live?16:21,'white',0,ink,game.live?undefined:numbers)
  if(!game.live)path(c,'M112 29L124 29L118 37Z',paper)
  const caption=game.load ? game.load+'  /  '+fps+' FPS' : 'ROUND  '+String(game.round.number).padStart(2,'0')
  label(c,caption,270,35,22,ink,5,'#faffed',numbers)
  for(const d of [-1,1])star(c,270+d*91,33,8,'#ffe66d',2,.1)
  for (const x of [453,505]) {
    oval(c,x,37,20,20,ink,3)
    oval(c,x,34,20,20,paper,3)
  }
  at(c,453,34,1,()=>{
    path(c,'M-11 -4H-6L0 -10V10L-6 4H-11Z',ink,1)
    path(c,audio?'M4 -5Q9 0 4 5M8 -9Q16 0 8 9':'M5 -4L12 4M5 4L12 -4',null,2.8)
  })
  if(paused) path(c,'M499 25L514 34L499 43Z',ink,1.8)
  else for(const x of [498,507]) box(c,x,25,5.5,18,2,ink)
}


export function prompt(c:Ctx,live:boolean) {
  path(c,'M-7 656Q267 643 547 656V975H-7Z',paper,4)
  path(c,'M-10 665Q270 652 550 665',null,3,'#ffdc7c')
  const caption=live?'コメントで参戦！':'タップ・コメントで参戦！'
  label(c,caption,271,684,live?30:26,ink,0,ink,display)
  for(const d of [-1,1])at(c,270,684,1,()=>{
    c.scale(d,1)
    const x=live?143:161
    line(c,x,-6,x+10,-14,4,'#ff9824')
    line(c,x+6,4,x+18,4,4,'#ff9824')
    star(c,x+38,-3,10,'#ffdb22',2)
  })
}

export function livePrompt(c:Ctx,theme:Theme) {
  box(c,0,242,540,96,0,paper)
  line(c,0,241,540,241,3,ink)
  line(c,0,338,540,338,3,ink)
  label(c,'コメントで参戦！',270,263,26,ink,0,ink,display)
  for(const side of SIDES) {
    const team=theme.teams[side]
    const x=side?398:142
    at(c,x,306,1,()=>{
      box(c,-116,-22,232,44,22,team.color,3)
      at(c,-86,1,.55,()=>team.head(c,'happy'))
      label(c,'「'+team.command+'」',14,0,27,'white',3,team.dark,display)
    })
  }
}

export function teamButton(c: Ctx, theme: Theme, side: Side, pressed: boolean) {
  const team = theme.teams[side]
  at(c,side?395:145,pressed?751:745,1,()=>{
    c.scale(1,.83)
    box(c,-117,-39,234,pressed?79:86,23,ink,5)
    box(c,-117,-40,234,pressed?76:83,23,team.dark,4.5)
    box(c,-115,-38,230,70,21,gradient(c,-39,32,team.bright,team.color,team.color))
    path(c,'M-103 -25Q-99 -32 -90 -32H91Q101 -31 104 -26',null,4,'#ffffff85')
    at(c,-73,0,.8,()=>team.head(c,'happy'),side?.09:-.11)
    const n = Math.min(37,136/team.command.length)
    label(c,team.command,31,0,n,team.dark,5,team.dark,display)
    label(c,team.command,31,-3,n,'#fffef2',2.2,team.dark,display)
  })
}


export function leaderboard(c:Ctx,theme:Theme,game:Game,avatar:(url:string)=>HTMLImageElement|undefined) {
  for(const side of SIDES) {
    const team=theme.teams[side]
    const users=game.audience.teams[side].top
    at(c,side?276:16,794,1,()=>{
      box(c,0,3,248,151,15,'#edd1a0',3)
      box(c,0,0,248,151,15,'#fffef5',3)
      box(c,1,1,246,34,14,team.dark)
      box(c,1,20,246,15,0,team.dark)
      crown(c,21,18)
      label(c,team.command+'軍',93,18,19,paper)
      label(c,'撃破',170,18,15,paper)
      label(c,'城ダメ',219,18,14,paper)
      for(let i=0;i<3;i++) {
        const y=55+i*37
        if(i!==0)line(c,11,y-19,235,y-19,1.6,'#f5e2bd')
        const player=users[i]
        const face=player?.face?avatar(player.face):undefined
        oval(c,21,y,12,12,['#ffcc25','#d1dce5','#e9a053'][i],1.8)
        label(c,String(i+1),21,y+1,18,ink,0,ink,numbers)
        if(face) {
          c.save()
          c.beginPath()
          c.arc(52,y,12,0,2*Math.PI)
          c.clip()
          c.drawImage(face,40,y-12,24,24)
          c.restore()
        }
        const name=Array.from(player?.name ?? '—')
        const max=face?4:6
        label(c,name.length<=max?name.join(''):name.slice(0,max-1).join('')+'…',face?106:94,y,17,ink)
        label(c,String(player?.kills??'–'),170,y+1,22,team.dark,0,ink,numbers)
        label(c,String(player?.damage??'–'),219,y+1,19,ink,0,ink,numbers)
      }
    })
  }
}
function crown(c:Ctx,x:number,y:number) {
  at(c,x,y,1,()=>path(c,'M-10 8L-14 -8L-6 -3L0 -12L6 -3L14 -8L10 8Z','#ffdb39',2))
}

export function overlay(c:Ctx,paused:boolean,game:Game,theme:Theme) {
  const {round}=game
  box(c,0,255,540,397,0,gradient(c,255,652,'#39202800','#39202895','#39202816'))
  if(paused) {
    label(c,'一時停止中',270,431,50,'#ffdc42',10,ink,display)
    label(c,'タップで再開',270,491,27,paper,6)
    return
  }
  for(let i=0;i<42;i++) {
    const x=(i*179+Math.sin(i+round.elapsed*.003)*18)%548
    const y=258+((i*97+round.elapsed*.115)%368)
    at(c,x,y,1,()=>box(c,-5,-7,10,14,1,['#ffdc2d','#fa5151','#79df49','#fffef3'][i%4],1.5),i+round.elapsed*.005)
  }
  const winner=round.winner===null?null:theme.teams[round.winner]
  const text=winner?winner.command+'軍の勝利！':'引き分け！'
  label(c,round.reason==='destroyed'?'本陣陥落！':'時間切れ',270,297,26,paper,7)
  label(c,text,270,360,49,ink,18,ink,display)
  label(c,text,270,356,49,winner?.color??'#ffb52b',9,paper,display)
  for(const side of SIDES) {
    const user=game.audience.teams[side].mvpUser
    const t=theme.teams[side]
    at(c,side?395:145,480,1,()=>{
      box(c,-116,-75,232,150,18,paper,4)
      box(c,-112,-71,224,41,15,t.dark)
      crown(c,-76,-52)
      label(c,t.command+' MVP',14,-51,21,'white')
      label(c,user?Array.from(user.name).slice(0,8).join(''):'—',0,-4,24,ink)
      label(c,'撃破 '+(user?.kills??0)+'   城ダメ '+(user?.damage??0),0,28,18,t.dark)
      label(c,'出撃 '+(user?.sent??0)+'   貢献 '+(user?.contribution??0),0,52,17,ink)
    })
  }
  label(c,'次の合戦まで あと'+round.countdown+'秒',270,595,27,paper,7)
}
