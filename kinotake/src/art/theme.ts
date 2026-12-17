import type { Pair } from '../model'
import { at, box, gradient, ink, line, oval, path, type Ctx } from './draw'

export type Mood = 'happy' | 'race' | 'dazed'
export interface Team {
  command: string
  bright: string
  color: string
  dark: string
  head: (c: Ctx, mood: Mood) => void
}
export interface Theme {
  title: string
  teams: Pair<Team>
}

function face(c: Ctx, mood: Mood) {
  for (const d of [-1,1]) {
    at(c,0,0,1,() => {
      c.scale(d,1)
      oval(c,17,18,4.5,2.7,'#ff9574')
      if (mood === 'dazed') {
        path(c,'M7 8l8 8m0 -8l-8 8',null,3.5)
      } else {
        oval(c,10,12,3.1,5.1,ink)
        oval(c,10,9.5,1.1,1.4,'white')
        if (mood === 'race') line(c,5,8,14,4,3.7)
      }
    })
  }
  if (mood === 'dazed') oval(c,0,21,4,5,'#e86951',2.4)
  else if (mood === 'race') path(c,'M-4 22 Q0 16 4 21',null,2.8)
  else path(c,'M-5 18 Q0 25 5 18',null,2.8)
}

export function mushroom(c: Ctx, mood: Mood) {
  const body = 'M-19 -10Q-34 17 -21 27C-11 35 12 35 21 27Q34 17 19 -10Z'
  path(c,body,gradient(c,1,32,'#fffceb','#ffebbc','#f7bd72'),4.5)
  path(c,'M-23 8Q0 3 23 8L21 -7H-21Z','#e48b4d70')
  face(c,mood)
  const cap = 'M-37 2C-46 -6 -36 -37 -10 -41C14 -46 33 -33 38 -13C44 10 28 6 17 3Q0 -1 -17 3Q-31 7 -37 2Z'
  path(c,cap,gradient(c,-42,5,'#ff6c49','#ff3f32','#df202c'))
  path(c,'M-38 -9Q-33 0 -17 -5Q0 -10 18 -6Q33 -2 37 -15Q44 8 27 5Q0 -3 -19 4Q-42 11 -38 -9Z','#c91e2c')
  at(c,-19,-23,1,()=> oval(c,0,0,7.7,10,'#fffae4'),.63)
  at(c,13,-28,1,()=> oval(c,0,0,9,7,'#fffae4'),.34)
  oval(c,29,-12,4.2,5.2,'#fff9e0')
  oval(c,1,-14,4.4,4,'#fff9df')
  path(c,'M-32 -22Q-22 -38 -5 -38',null,2.5,'#ffaf78')
  path(c,cap,null,4.6)
}

export function shoot(c: Ctx, mood: Mood) {
  path(c,'M0 -24Q-17 -29 -16 -48Q-3 -46 2 -34Q8 -48 23 -47Q19 -26 0 -24Z','#64c93a',4)
  path(c,'M0 -26Q5 -34 12 -39',null,2.6,'#257b3b')
  const shape = 'M-31 16Q-31 0 -16 -24Q-5 -41 5 -34C18 -26 29 1 31 16Q33 33 0 33Q-33 33 -31 16Z'
  path(c,shape,gradient(c,-35,32,'#ffb82c','#ffe79b','#ffefc6','#ffc253'))
  path(c,'M-30 11Q-15 -4 0 2Q13 -7 30 10L25 -4L1 -14L-25 -5Z','#e68932')
  path(c,'M-26 -4Q-13 -8 0 2Q11 -7 26 -5Q20 -19 10 -25L-13 -25Z','#a5d93d',3.2)
  path(c,'M-18 -20Q-7 -21 5 -12Q9 -18 18 -19Q7 -37 1 -36Q-9 -37 -18 -20Z','#68bf34',3.4)
  path(c,'M-16 -12L-12 -15M-5 -28L-2 -30',null,3,'#f1ff9a')
  path(c,'M-30 8Q-26 21 -14 29L-24 28Q-33 22 -30 8M30 8Q26 21 14 29L24 28Q33 22 30 8','#79b831',2.7)
  path(c,shape,null,4.5)
  face(c,mood)
}

export const forest: Theme = {
  title: '大合戦',
  teams: [
    { command: 'きのこ', bright: '#ff7153', color: '#fa4038', dark: '#c41e30', head: mushroom },
    { command: 'たけのこ', bright: '#9bdd39', color: '#55bb34', dark: '#24833b', head: shoot },
  ],
}

export function cyclist(c: Ctx, team: Team, pedal: number, fallen: boolean) {
  const { color } = team
  const pump = Math.sin(pedal*2)*1.8
  // Wheels, spinning spokes, hubs and a two-triangle bicycle frame.
  for (const x of [-32,32]) {
    oval(c,x,0,20,20,'#fff7e4a8',6)
    at(c,x,0,1,() => {
      for (let i=0;i<5;i++) {
        line(c,0,-17,0,17,1.5,'#937260')
        c.rotate(Math.PI/5)
      }
    },pedal)
    oval(c,x,0,16.7,16.7,null,2.1,'#fffbdb')
  }
  const leg = (offset: number) => {
    const px = -2+Math.cos(pedal+offset)*10, py = Math.sin(pedal+offset)*10 - 4
    const knee = 4 + (px+py)*.48
    path(c,`M-14 ${-35+pump} L${knee} ${py*.44-22} L${px} ${py}`,null,6)
    line(c,px-3,py,px+6,py,6)
  }
  leg(Math.PI)
  const frame = 'M-32 0L-14 -28L19 -29L-2 -3L-32 0M-2 -3L-19 -37M32 0L16 -41L25 -44'
  path(c,frame,null,7.6)
  path(c,frame,null,3.1,color)
  for (const x of [-32,32]) oval(c,x,0,3,3,'#fff6ca',2)
  line(c,-24,-36,-10,-36,5.5)
  oval(c,-2,-4,6,6,'#ffeebb',3)
  line(c,-2,-4,-2+Math.cos(pedal)*10,Math.sin(pedal)*10-4,3)
  leg(0)
  // A leaning stick figure grips the bars, with a fluttering team scarf.
  path(c,`M-15 ${-36+pump} Q-11 -55 6 ${-61+pump} L14 -75`,null,9)
  path(c,`M4 ${-58+pump}L11 -46L25 -44`,null,6)
  oval(c,25,-44,4,4,'#ffefc0',3)
  at(c,3,-60+pump,1,() => {
    path(c,`M-4 -5 Q-22 ${Math.sin(pedal)*7} -36 -10 L-31 -2L-40 2 Q-22 9 -4 2Z`,color,3)
    box(c,-9,-6,22,11,5,color,3)
  })
  at(c,10,-85+pump,.97,() => team.head(c,fallen?'dazed':'race'),fallen?-.3:.12)
}
