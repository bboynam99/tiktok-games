import type { Pair } from '../model'
import { at, gradient, ink, line, oval, path, type Ctx } from './draw'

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

// Stick figure animation frames are baked once into sprites by the renderer.
// Local origin is the contact point of the feet.
export function infantry(c:Ctx,team:Team,pose:number) {
  const throwPose=pose===4||pose===5
  const fallen=pose===6
  const step=fallen?5:throwPose?3:Math.sin(pose*Math.PI/2)*4.4
  const bob=throwPose?0:Math.abs(step)*.3
  const hip=-8-bob
  path(c,`M${-3-step} -1L-1 ${hip}L${3+step} -1`,null,3.1)
  line(c,-1,hip,1,-18-bob,4)
  path(c,`M1 -14L-8 -14L-12 -18L-10 -13L-14 -11L-3 -10Z`,team.color,1.4)
  const hand=pose===4?[-10,-24]:pose===5?[11,-17]:[6+step,-10]
  line(c,0,-14,hand[0],hand[1],3)
  line(c,0,-14,-5-step*.7,fallen?-20:-9,2.8)
  at(c,1,-24-bob,.31,()=>team.head(c,fallen?'dazed':'race'),pose===4?-.28:.1)
}

export function ammo(c:Ctx,side:number) {
  if(side===0) {
    path(c,'M-2 0L-3 6Q0 8 3 6L2 0Z','#fff3b8',1.6)
    path(c,'M-7 0C-6 -10 6 -10 7 0Q6 3 0 2Q-7 3 -7 0Z','#ff3b25',1.6)
    oval(c,-2,-3,1.8,1.8,'white')
    oval(c,3,-2,1,1,'white')
  } else {
    path(c,'M0 -9Q8 0 6 5Q0 8 -6 5Q-8 0 0 -9Z','#83e329',1.6)
    path(c,'M-5 0L0 3L5 0M-3 -4L0 -2L3 -4',null,1.6,'#216736')
  }
}
