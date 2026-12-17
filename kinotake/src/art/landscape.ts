import { at, box, gradient, ink, line, oval, path, star, style, type Ctx } from './draw'
import { cyclist, type Theme } from './theme'
import { SIDES } from '../model'

function cloud(c: Ctx, x: number, y: number, scale: number) {
  at(c,x,y,scale,() => {
    const p = 'M-77 1Q-77 -21 -51 -21C-54 -56 -11 -68 5 -44Q34 -53 38 -24Q65 -27 69 0Q44 8 -77 1Z'
    path(c,p,'#fffef2',4,'#75cce0')
    path(c,'M-74 -2Q-63 -14 -44 -10Q-18 -24 5 -12Q37 -19 64 -3Q24 3 -74 -2','#d3f7ff')
    oval(c,87,-4,10,4,'#fffef2')
  })
}

function grass(c: Ctx, x: number, y: number, scale: number, color: string) {
  at(c,x,y,scale,()=>path(c,'M-10 0Q-12 -5 -17 -11Q-10 -12 -5 -7Q-3 -16 1 -19Q6 -15 4 -8Q10 -14 17 -14L10 0Z',color))
}

function bush(c: Ctx, x: number, y: number, s: number) {
  at(c,x,y,s,() => {
    const p = 'M-55 1C-66 -24 -54 -38 -39 -37Q-36 -55 -21 -54C-8 -80 23 -67 24 -46Q44 -47 44 -30Q64 -27 59 0Z'
    path(c,p,'#48ad50',3,'#298650')
    path(c,'M-58 -16Q-63 -38 -37 -35Q-34 -56 -19 -52Q-1 -81 20 -51Q0 -55 -11 -36Q-29 -40 -29 -24Q-47 -29 -58 -16','#9fdd48')
    grass(c,4,-12,.72,'#81d958')
    oval(c,-26,-37,4,3,'#daf876')
  })
}

function flower(c: Ctx, x: number, y: number, s: number) {
  at(c,x,y,s,() => {
    line(c,0,0,1,14,3,'#32893f')
    for (let i=0;i<5;i++) {
      oval(c,0,-5,4,5,'#fffef2')
      c.rotate(Math.PI*2/5)
    }
    oval(c,0,0,4,4,'#ffb328')
  })
}

function hills(c: Ctx) {
  path(c,'M0 390Q75 366 145 451Q177 405 216 447Q302 337 359 443Q418 385 469 444Q522 389 555 396V550H0Z','#9be1d3',3,'#74d2c4')
  path(c,'M182 459Q235 385 286 392Q242 408 228 472M332 454Q393 388 438 422Q403 419 379 474','#c0efd0')
  path(c,'M-5 448Q106 372 188 485Q225 451 284 492Q313 406 388 463Q479 368 553 418V561H-5Z','#64cbb2',3,'#51bdae')
  path(c,'M-4 452Q99 388 154 460Q90 419 70 491M288 490Q321 416 384 465Q352 451 328 497M422 445Q491 391 550 422V466','#95e39b')
  for (let i=0;i<34;i++) {
    const x = (i*107)%540
    const y = 455 + Math.sin(x*.039)*17 + i%5*4
    oval(c,x,y,2,4,'#c7f3b4')
  }
  path(c,'M-5 497Q92 429 215 502Q295 511 384 465Q465 420 552 466V557H-5Z','#b7e659',3,'#67c068')
  path(c,'M0 489Q158 480 266 509Q358 445 545 495V563H0Z','#77cf61')
  // Little stand of spruce trees and distant picket fence.
  for (let i=0; i<26; i++) {
    const x = i*23 - 18
    const s = (.55 + Math.cos(i*13)*.18 + Math.sin(i*47)*.12) * (1.08 + Math.abs(x-265)*.002)
    at(c,x,534,s,() => {
      path(c,'M-7 -5V-44H6V-5','#83472b')
      const fir = 'M0 -99L-20 -65L-12 -65L-27 -42L-16 -43L-31 -20Q-6 -14 30 -20L15 -43L26 -43L12 -65L20 -65Z'
      path(c,fir,i%2?'#41b566':'#329a65',3,'#288762')
      path(c,'M0 -94L-17 -66L-5 -70L-21 -46L-6 -52L-24 -22L-4 -29Z','#7ad855')
    })
  }
  box(c,-10,527,560,77,0,'#8bcf45')
  for (const y of [530,550]) {
    box(c,-8,y,560,11,1,'#c88145',2.4,'#995e32')
    box(c,-8,y,560,4,0,'#ffcd79')
  }
  for (let x=10;x<560;x+=47) {
    box(c,x,520,15,48,4,'#ffc672',2.6,'#9d6337')
    box(c,x+10,522,3,44,1,'#e69653')
    oval(c,x+7,535,2,2,'#944e29')
  }
  for (let i=0;i<14;i++) {
    const x=i*45-18
    bush(c,x,572,.42+Math.abs(x-270)/430+.13*Math.sin(i*93))
  }
}

// Painted once at device resolution and cached behind the moving riders.
export function landscape(c: Ctx) {
  style(c)
  box(c,0,0,540,960,0,gradient(c,0,480,'#59d5fb','#97e7fc','#fffbc2'))
  for (let i=0;i<22;i++) {
    at(c,270,413,1,()=>path(c,'M0 0L-36 -580H40Z','#fffcd337'),i*2*Math.PI/22)
  }
  cloud(c,-5,148,1.4)
  cloud(c,531,183,1.65)
  cloud(c,78,219,.54)
  cloud(c,89,406,1.29)
  cloud(c,494,390,1.4)
  cloud(c,365,424,.55)
  for (const [x,y,r] of [[120,61,6],[431,54,5],[25,206,10],[518,222,7],[136,370,8],[416,362,6]]) {
    star(c,x,y,r,'#fffdeb',0)
  }
  hills(c)
  path(c,'M-10 559Q218 567 550 558V650H-10Z','#a7df39')
  path(c,'M-10 561Q262 574 550 560V580Q263 595 -10 576Z','#d1ec50')
  for (let i=0;i<30;i++) {
    const x=(i*97)%550
    grass(c,x,564+i%4*5,.35+i%3*.16,i%2?'#73bc34':'#579d32')
    if (i%3===0) flower(c,x,546+i%5*3,.6+i%4*.16)
  }
  // Sunlit dirt course with a painted half-way line.
  const road = 'M-5 584Q242 575 546 584V765H-5Z'
  path(c,road,gradient(c,578,754,'#ffc066','#ffdf95','#ffc165'),4,'#ce8538')
  path(c,'M-4 592Q260 583 546 592',null,6,'#ffedaf')
  for (let i=0;i<106;i++) {
    const x=i*127.13%540, y=596+(i*67.7%153)
    oval(c,x,y,2+i%6,1.2+i%2,i%3===0?'#fff1b4':'#e899475f')
    if (i%6===0) line(c,x-5,y+7,x-3,y+7,3,'#e19041a1')
  }
  for (let y=588;y<745;y+=33) {
    box(c,265,y,10,20,2,'#fff6ce')
  }
  path(c,'M-8 722Q229 708 550 721L550 960H-8Z','#8aca34',4,'#a87726')
  path(c,'M-8 730Q229 716 550 729',null,9,'#e0f452')
  for (let i=0;i<26;i++) {
    const x=i*23-10
    grass(c,x,731+i%4*3,.65+i%5*.19,i%2?'#6cb126':'#afd633')
    if (i%4===0) flower(c,x,718+i%3*5,.83)
  }
}

export function flags(c: Ctx, theme: Theme, t: number) {
  for (const s of SIDES) {
    at(c,s ? 516:24,530,.94,() => {
      if (s) c.scale(-1,1)
      c.rotate(-.045)
      line(c,0,-125,0,0,8,'#76472e')
      line(c,0,-125,0,0,3,'#ffcf78')
      oval(c,0,-128,7,7,'#ffd646',3,'#75412e')
      const h = Math.sin(t*.004 + s)*6
      const fabric = `M3 -118C34 -132 56 ${-97+h} 86 ${-114+h}L72 ${-87+h}L86 ${-60+h}C53 ${-44+h} 31 -80 3 -63Z`
      path(c,fabric,theme.teams[s].color,3,'#613627')
      path(c,'M7 -113Q26 -118 46 -106',null,3,'#ffffff80')
      at(c,35,-89+h*.38,.41,()=>theme.teams[s].head(c,'happy'),.16)
    })
  }
}

// A second, monochrome illustration fills wide screens outside the 9:16 frame.
export function backdrop(canvas: HTMLCanvasElement, theme: Theme) {
  const w = innerWidth, h = innerHeight
  const gap = (w - document.querySelector('main')!.clientWidth) / 2
  if (gap < 20) { canvas.width = 0; return }
  const ratio = Math.min(2,devicePixelRatio)
  canvas.width = w*ratio
  canvas.height = h*ratio
  const c = canvas.getContext('2d')!
  c.scale(ratio,ratio)
  style(c)
  const shade = '#ecbd6c'
  const tint = '#fff5d9'
  for (const side of SIDES) {
    at(c,side ? w : 0,h,1,() => {
      if (side) c.scale(-1,1)
      const u = Math.max(.58,Math.min(gap/420,h/800))
      c.scale(u,u)
      const height = h/u
      c.globalAlpha = .48
      for (let i=0;i<2;i++) {
        at(c,i===0? 35:gap/u*.7, -height*(i===0?.78:.91), i===0?1.42:.82,() => {
          path(c,'M-113 0Q-110 -30 -68 -30C-63 -70 -7 -77 9 -45Q47 -52 48 -22Q85 -20 90 0Z','#fffef5',4,shade)
          line(c,104,-1,121,-1,4,shade)
        })
      }
      path(c,'M-5 -212Q83 -291 252 -126Q376 -213 620 -204V10H-5Z','#ffe298',5,shade)
      path(c,'M-6 -98Q165 -215 353 -76Q516 -186 620 -163V10H-6Z','#ffda87',5,shade)
      for (let i=0;i<14;i++) grass(c,i*48, -38-(i*33%71),.8+(i%3)*.3,shade)
      for (const [x,y,r] of [[55,.6,15],[338,.78,17],[276,.26,24],[70,.32,9],[194,.82,11],[326,.32,9]]) {
        at(c,x,-y*height,r/12,()=>path(c,'M0 -15Q2 -2 11 0Q2 2 0 15Q-2 2 -11 0Q-2 -2 0 -15Z','#fffef4',2.5,'#ecac48'))
      }
      if (gap/u > 240) {
        const size = Math.min(2.1,gap/u/191)
        at(c,gap/u*.46,-height*.417,size,() => {
          // Re-tint the illustrated bike as a warm paper watermark.
          const sprite = document.createElement('canvas')
          sprite.width=480
          sprite.height=540
          const ctx = sprite.getContext('2d')!
          style(ctx)
          ctx.translate(265,436)
          ctx.scale(3,3)
          cyclist(ctx,theme.teams[side],side?2.8:.55,false)
          for (let j=0;j<4;j++) line(ctx,-85+j*5,-23-j*13,-60+j*6,-23-j*13,2,ink)
          const pixels = ctx.getImageData(0,0,480,540)
          const rgba = pixels.data
          for(let i=0;i<rgba.length;i+=4) {
            const light = (rgba[i]+rgba[i+1]+rgba[i+2])/765
            rgba[i] = 214 + 60*light
            rgba[i+1] = 139 + 110*light
            rgba[i+2] = 40 + 169*light
          }
          ctx.putImageData(pixels,0,0)
          c.globalAlpha=.41
          c.drawImage(sprite,-265/3,-436/3,160,180)
        },-.13)
      }
      c.globalAlpha=.58
      for (let i=0;i<4;i++) {
        oval(c,i*82-30,20,82,100-i*15,tint,4,shade)
      }
    })
  }
}
