import { at, box, gradient, ink, line, oval, paper, path, star, style, type Ctx } from './draw'
import { infantry, type Theme } from './theme'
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

export function landscape(c:Ctx) {
  style(c)
  box(c,0,0,540,960,0,gradient(c,0,365,'#59d5fb','#a8efff','#fffabd'))
  for(let i=0;i<26;i++) at(c,270,305,1,()=>path(c,'M0 0L-28 -450H28Z','#fffcd33f'),i*2*Math.PI/26)
  cloud(c,6,139,1.18)
  cloud(c,527,135,1.22)
  cloud(c,273,209,.8)
  at(c,0,0,1,()=>{
    c.translate(0,1)
    c.scale(1,.51)
    hills(c)
  })
  path(c,'M-10 302Q270 260 550 302V703H-10Z','#66c647',3,'#369554')
  path(c,'M-15 315Q270 271 555 315V665H-15Z','#bce757',4,'#edfa76')
  const soil='M-12 347Q45 320 97 310Q270 270 450 310Q495 313 552 343V589Q488 639 450 636Q270 681 90 636Q32 624 -12 599Z'
  path(c,soil,gradient(c,284,652,'#ffdf83','#fff0a7','#ffda7c'),7,'#efa54b')
  path(c,soil,null,3,'#fff8b4')
  for(let i=0;i<230;i++){
    const x=i*127.13%540, y=320+(i*67.7%301)
    oval(c,x,y,1+i%5,1+i%2,i%3===0?'#fff6c4':'#d98c3433')
  }
  for(const d of [-1,1]) {
    at(c,270,469,1,()=>{
      c.scale(d,1)
      path(c,'M270 -84H216C116 -83 113 92 219 91H275',null,4,'#fff9d480')
      for(let i=0;i<3;i++) {
        at(c,113+i*25,0,1,()=>path(c,'M13 -21L-3 0L13 21',null,9,'#fff8c3'))
      }
      for(let i=0;i<9;i++){
        const x=30+i*32
        grass(c,x,-179+x*x*.00043,.52,'#599d35')
        if(i%2) flower(c,x+12,-187+x*x*.00043,.61)
        grass(c,x,193-x*x*.00055,.78,'#62a728')
        if(i%2) flower(c,x-10,185-x*x*.00053,.76)
      }
      for(let i=0;i<6;i++) {
        bush(c,285-i*31,210,.65-i*.058)
        bush(c,275-i*22,-139-i*5,.71-i*.085)
      }
    })
  }
}

// Team strongholds are rendered into cached transparent canvases.
export function fortress(c:Ctx, side:0|1, theme:Theme) {
  const team=theme.teams[side]
  oval(c,0,2,46,14,'#7f472d57')
  for(const d of [-1,1]) {
    at(c,d*29,-3,1,()=>{
      box(c,-12,-42,24,45,3,'#bb7b4b',3)
      for(let i=0;i<3;i++) box(c,-13+i*10,-49,7,11,1,'#f4c986',2)
      line(c,-9,-32,10,-32,3,'#f3b268')
      box(c,-2,-23,5,10,2,ink)
    })
  }
  box(c,-27,-65,54,74,7,'#ffdf9b',3.6)
  for(let i=0;i<4;i++) {
    line(c,-22,-42+i*11,22,-42+i*11,2,'#d89c5a')
    line(c,-18+i%2*8,-42+i*11,-18+i%2*8,-33+i*11,2,'#d89c5a')
  }
  path(c,'M-16 8V-10C-16 -34 16 -34 16 -10V8Z','#773c28',3)
  for(const x of [-9,-3,3,9]) line(c,x,-15,x,5,2,'#a75d37')
  box(c,-13,-8,26,4,2,'#ffb626',1.7)
  if(side===0) {
    path(c,'M-38 -52Q-37 -91 0 -93Q36 -91 38 -52Q34 -43 0 -49Q-35 -43 -38 -52Z',gradient(c,-87,-46,team.bright,team.color,team.dark),4)
    for(const [x,y,r] of [[-19,-72,6],[4,-80,7],[23,-65,5],[-4,-59,4]]) oval(c,x,y,r,r*.9,paper)
  } else {
    path(c,'M-36 -49Q-24 -85 0 -101Q24 -85 36 -49L0 -43Z',team.color,4)
    path(c,'M-23 -76Q-7 -76 0 -69Q8 -77 23 -76L34 -60Q14 -62 0 -54Q-14 -62 -34 -60Z',team.bright,3)
    path(c,'M-31 -60Q-12 -62 0 -54Q12 -62 31 -60L39 -46Q14 -50 0 -41Q-14 -50 -39 -46Z',team.dark,3)
    line(c,-10,-84,0,-93,3,'#c3ff7b')
  }
  oval(c,0,-38,14,14,'#ffd136',3)
  star(c,0,-38,10,'#fffcd6',1.7,0,5)
}

export function pennant(c:Ctx, side:0|1, theme:Theme, time:number) {
  at(c,side?498:42,FIELD_Y-87,1,()=>{
    if(side)c.scale(-1,1)
    line(c,0,0,0,-61,5)
    oval(c,0,-61,4,4,'#ffdc35',2)
    const wave=Math.sin(time*5+side)*4
    path(c,`M2 -55C20 -66 35 ${wave-42} 58 ${wave-53}L50 ${wave-37}L58 ${wave-20}C32 ${wave-10} 19 -32 2 -21Z`,theme.teams[side].color,2.6)
    at(c,23,-38+wave*.4,.31,()=>theme.teams[side].head(c,'happy'),.12)
  })
}
const FIELD_Y=475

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
          at(ctx,-6,-6,3.62,()=>infantry(ctx,theme.teams[side],5))
          at(ctx,50,-120,.36,()=>theme.teams[side].head(ctx,'happy'),.52)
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
