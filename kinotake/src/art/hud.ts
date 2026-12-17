import { ROUND_MS, SIDES, type Connection, type Pair, type Side } from '../model'
import type { Theme } from './theme'
import { at, box, display, gradient, ink, label, line, numbers, oval, paper, path, star, type Ctx } from './draw'

function logo(c: Ctx, theme: Theme) {
  // Draw the whole word at each outline depth, so neighbouring letters share
  // one continuous die-cut border.
  const top = theme.teams[0].command + '・' + theme.teams[1].command
  const letters = Array.from(top)
  const size = Math.min(53,394/letters.length)
  const split = top.indexOf('・')
  const title = Array.from(theme.title)
  for (const [width,dy,border] of [[18,5,ink],[17,0,'#fffef1'],[9,3,ink],[7,0,ink],[0,0,ink]] as const) {
    letters.forEach((letter,i) => {
      const pos = i-(letters.length-1)/2
      const x = 266 + pos*size*.98
      const y = 85 + pos*pos*1.82 + (i%2?0:2)
      const team = theme.teams[i<split?0:1]
      at(c,x,y+dy,1,() => {
        const paint = i===split?'#ffcc20':gradient(c,-20,23,team.bright,team.color)
        label(c,letter,0,0,size*.94,paint,width,border,display)
      },pos*.064)
    })
    title.forEach((letter,i) => {
      const pos = i-(title.length-1)/2
      const size = Math.min(83,255/title.length)
      at(c,267+pos*size*1.04,161+pos*pos*5+dy,1,() => {
        c.transform(1,0,-.08,1,0,0)
        const paint = gradient(c,-38,35,'#fff679','#ffdf25','#ff9e18')
        label(c,letter,0,0,size*.96,paint,width ? width+2 : 0,border,display)
      },pos*.087)
    })
  }
  for (const d of [-1,1]) {
    at(c,270,176,1,() => {
      c.scale(d,1)
      path(c,'M145 -9L208 -24L211 -12L149 -3Z M153 6L194 9L192 19L150 12Z M145 20L172 29L168 37L143 25Z','#fff6ce',3)
      star(c,223,-66,15,'#ffe233',3,.15)
      star(c,88,37,7,'#fffce1',2,.24)
    })
  }
}

function scoreBase(c: Ctx, theme: Theme) {
  box(c,26,251,488,75,37,ink,6)
  for (const side of SIDES) {
    const team = theme.teams[side]
    at(c,side?540:0,0,1,() => {
      if(side)c.scale(-1,1)
      box(c,25,247,275,75,36,team.dark,5)
      box(c,29,250,265,64,32,gradient(c,250,315,team.bright,team.color))
      path(c,'M66 255H254',null,4,'#ffffff66')
      for (let i=0;i<4;i++) path(c,`M${104+i*15} 263l11 17l-11 17h-7l11 -17l-11 -17Z`,'#ffffff27')
      oval(c,65,285,47,47,'#fff8d9',5)
      oval(c,65,285,39,39,team.bright,2.5,team.dark)
      at(c,65,288,.99,()=>team.head(c,'happy'),.07)
    })
  }
  label(c,'撃破・突破で ＋1点！',270,365,23,ink,7,'#fffdf3')
}

export function scores(c: Ctx, score: Pair<number>, remaining: number, pulse: Pair<number>) {
  for (const side of SIDES) {
    const n = score[side]
    at(c,side?373:167,287,1+Math.max(0,pulse[side])*.14,() => {
      label(c,String(n),0,3,n>99?43:56,ink,5,ink,numbers)
      label(c,String(n),0,0,n>99?43:56,'#fffdee',4,ink,numbers)
    })
  }
  const last = remaining <= 10000
  at(c,270,284,1,() => {
    oval(c,0,4,56,56,ink,5)
    oval(c,0,0,56,56,paper,5)
    oval(c,0,0,46.5,46.5,'#fffae7',8,'#e9d4b1')
    c.beginPath()
    c.arc(0,0,46.5,-Math.PI/2,-Math.PI/2+Math.PI*2*remaining/ROUND_MS)
    c.lineWidth = 8
    c.strokeStyle = last?'#ff433b':'#ffb317'
    c.stroke()
    label(c,String(Math.ceil(remaining/1000)),0,2,53,last?'#e83228':ink,0,ink,numbers)
  })
}

export function toolbar(c: Ctx, connection: Connection, round: number, audio: boolean, paused: boolean) {
  const [name,color] = {
    demo: ['DEMO','#ffdb2d'], connected:['LIVE','#ff4b42'],
    connecting: ['接続中','#fcaf24'], retrying: ['再接続中','#ff784c'],
  }[connection]
  const latin = connection==='demo'||connection==='connected'
  box(c,18,17,latin?95:110,34,17,ink)
  oval(c,35,34,6,6,color)
  label(c,name,latin?76:83,35,latin?20:16,'white',0,ink,latin?numbers:undefined)
  at(c,270,36,1,()=> {
    label(c,'ROUND  '+String(round).padStart(2,'0'),0,0,23,ink,5,'#faffed',numbers)
    for (const d of [-1,1]) star(c,d*77,-2,8,'#ffe66d',2,.1)
  })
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

function prompt(c: Ctx, demo: boolean) {
  path(c,'M-7 748Q267 722 547 748V975H-7Z',paper,5)
  path(c,'M-10 759Q270 733 550 759',null,4,'#ffdc7c')
  // Deliberately keep the same commands visible in demo and broadcast.
  at(c,101,782,1,()=>{
    box(c,-19,-15,39,28,10,'#ffdb35',3.5)
    path(c,'M-9 11L-12 21L0 11','#ffdb35',3.4)
    path(c,'M-11 10H1L-8 14Z','#ffdb35')
    for (const x of [-9,0,9]) oval(c,x,0,2.5,2.5,ink)
  })
  label(c,'コメントで参戦！',292,783,36,ink,0,ink,display)
  for (const d of [-1,1]) {
    at(c,270,783,1,() => {
      c.scale(d,1)
      line(c,211,-10,221,-18,5,'#ff9824')
      line(c,216,3,230,3,5,'#ff9824')
      line(c,211,14,220,20,5,'#ff9824')
    })
  }
  label(c,demo?'タップでも出撃できるよ！':'60秒で得点の多いチームが勝利！',270,930,22,'#704324')
  for (const d of [-1,1]) {
    at(c,270,929,1,()=>{
      c.scale(d,1)
      const length = demo?155:184
      line(c,length,0,235,0,2.5,'#e8c484')
      oval(c,length,0,3,3,'#e8c484')
    })
  }
}

export function teamButton(c: Ctx, theme: Theme, side: Side, pressed: boolean) {
  const team = theme.teams[side]
  at(c,side?395:145,pressed?863:856,1,()=>{
    box(c,-117,-39,234,pressed?79:86,23,ink,5)
    box(c,-117,-40,234,pressed?76:83,23,team.dark,4.5)
    box(c,-115,-38,230,70,21,gradient(c,-39,32,team.bright,team.color,team.color))
    path(c,'M-103 -25Q-99 -32 -90 -32H91Q101 -31 104 -26',null,4,'#ffffff85')
    at(c,-73,-1,.83,()=>team.head(c,'happy'),side?.09:-.11)
    const n = Math.min(37,136/team.command.length)
    label(c,team.command,31,0,n,team.dark,5,team.dark,display)
    label(c,team.command,31,-3,n,'#fffef2',2.2,team.dark,display)
  })
}

export function decor(c: Ctx, theme: Theme, demo: boolean) {
  logo(c,theme)
  scoreBase(c,theme)
  prompt(c,demo)
}

export function overlay(c: Ctx, paused: boolean, winner: Side|null, theme: Theme, seconds: number) {
  box(c,0,387,540,317,0,gradient(c,387,704,'#39202800','#39202885','#39202800'))
  if (paused) {
    label(c,'一時停止中',270,501,56,'#ffdc42',12,ink,display)
    label(c,'タップで再開',270,570,31,paper,7)
  } else {
    const team = winner === null?null:theme.teams[winner]
    for(let i=0;i<40;i++) {
      const x = (i*179+Math.sin(i+seconds*4)*18)%548
      const y = 390+((i*97+(5-seconds)*115)%310)
      at(c,x,y,1,()=>box(c,-5,-7,10,14,1,['#ffdc2d','#fa5151','#79df49','#fffef3'][i%4],1.5),i+seconds*4)
    }
    if (team) at(c,270,447,1.42,()=>team.head(c,'happy'),.13*Math.sin(seconds*5))
    const text = team ? team.command+'の勝利！':'引き分け！'
    label(c,text,270,548,51,ink,19,ink,display)
    label(c,text,270,543,51,team?.color??'#ffb52b',10,paper,display)
    box(c,110,601,320,49,24,ink)
    label(c,`次の試合まで あと${Math.ceil(seconds)}秒`,270,625,24,paper)
  }
}
