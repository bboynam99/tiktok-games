import './style.css'
import { Game } from './game'
import { SIDES, type Pair } from './model'
import { TikFinitySource } from './sources'
import { forest as theme } from './art/theme'
import { backdrop } from './art/landscape'
import { Scene, type View } from './art/scene'

const element = (id: string) => document.getElementById(id)!
const audio = element('audio')
const pause = element('pause')
const status = element('status')
const live = new URLSearchParams(location.search).get('mode') === 'live'
const commands: Pair<string> = [theme.teams[0].command,theme.teams[1].command]

const view:View={audio:false,paused:false,pressed:[0,0],connection:live?'connecting':'demo',fps:0}
const game=new Game(commands,live)
const settings=element('settings')
const demo=element('demo')
const main=document.querySelector('main')!
main.classList.toggle('live',live)

const paintBackdrop = () => backdrop(element('backdrop') as HTMLCanvasElement,theme)
paintBackdrop()
window.addEventListener('resize',paintBackdrop)

let sound: AudioContext | undefined
function beep(from: number, to: number, duration: number, volume=.08) {
  if (!sound || !view.audio) return
  const osc = sound.createOscillator()
  const gain = sound.createGain()
  osc.type = 'triangle'
  const t = sound.currentTime
  osc.frequency.value = from
  osc.frequency.exponentialRampToValueAtTime(to,t+duration)
  gain.gain.setValueAtTime(volume,t)
  gain.gain.exponentialRampToValueAtTime(.001,t+duration)
  osc.connect(gain).connect(sound.destination)
  osc.start(t)
  osc.stop(t+duration)
}
audio.onclick = () => {
  sound ??= new AudioContext()
  void sound.resume()
  view.audio = !view.audio
  audio.setAttribute('aria-pressed', String(view.audio))
  audio.setAttribute('aria-label',view.audio?'効果音をオフ':'効果音をオン')
  beep(420,920,.17)
}
pause.onclick = () => {
  view.paused = !view.paused
  pause.setAttribute('aria-label',view.paused?'再開':'一時停止')
  document.querySelector('main')!.classList.toggle('paused',view.paused)
}

if(!live) {
  demo.hidden=false
  const menu=(show:boolean)=>{
    settings.hidden=!show
    demo.setAttribute('aria-expanded',String(show))
    main.classList.toggle('menu',show)
  }
  demo.onclick=()=>menu(settings.hidden)
  element('close').onclick=()=>menu(false)
  document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
  const restart=(load:number)=>{
    game.restart(load)
    if(view.paused)pause.click()
    element('left').hidden=element('right').hidden=load>0
    element('return').hidden=!load
    view.pressed=[0,0]
    menu(false)
  }
  element('return').onclick=()=>restart(0)
  for(const button of settings.querySelectorAll<HTMLButtonElement>('button:not(#close)')) {
    button.onclick=()=>{
      restart(Number(button.dataset.load)||0)
    }
  }
  for(const side of SIDES) {
    const button=element(side?'right':'left')
    button.hidden=false
    button.setAttribute('aria-label',commands[side]+'で出撃')
    button.onclick=()=>{
      if(view.paused || !settings.hidden)return
      if(game.load) { menu(true); return }
      if(!game.manual(side))return
      view.pressed[side]=game.now+150
      beep(340,680,.14)
    }
  }
}

async function run() {
  await Promise.all([
    document.fonts.load('400 34px "Dela Gothic One"','大合戦きのこたけのこ'),
    document.fonts.load('900 17px "M PLUS Rounded 1c"','撃破あa'),
    document.fonts.load('400 53px "Lilita One"','60'),
  ]).catch(() => undefined)

  const scene=new Scene(element('game') as HTMLCanvasElement,theme,live)
  let disconnect:(()=>void)|undefined
  const connect=()=>{
    if(live && !disconnect) disconnect=new TikFinitySource().start(
      event=>game.accept(event),state=>{view.connection=state})
  }
  connect()
  window.addEventListener('pagehide',()=>{disconnect?.();disconnect=undefined})
  window.addEventListener('pageshow',connect)

  let last=performance.now(), stamp=last, frames=0, lastInfo=-Infinity, lastTone=0
  let pausedFrame=false
  const frame=(now:number)=>{
    requestAnimationFrame(frame)
    const delta=Math.max(0,now-last)
    last=now
    if(view.paused && pausedFrame)return
    const changed=view.paused!==pausedFrame
    pausedFrame=view.paused
    const wasResult=game.round.result
    const defeats=game.battle.defeats
    if(!view.paused) game.advance(delta)
    if(game.round.result && !wasResult)beep(395,1100,.58,.16)
    if(game.battle.defeats>defeats && now-lastTone>140) {
      beep(450,80,.13)
      lastTone=now
    }
    frames++
    if(now-stamp>=1000) {
      view.fps=Math.round(frames*1000/(now-stamp))
      stamp=now
      frames=0
    }
    if(changed || now-lastInfo>=120 || wasResult!==game.round.result) {
      const phase=view.paused?'一時停止中':game.round.result?'試合終了':'対戦中'
      const stats=SIDES.map(s=>commands[s]+'軍 '+game.battle.count[s]+'体 HP'+game.battle.hp[s])
      const names=game.battle.notices.map(n=>n.text)
      const text=[view.connection,'第'+game.round.number+'試合',phase,...stats,'参加'+game.audience.size+'人 出撃'+game.audience.sent,...names].join(' ')
      if(status.textContent!==text)status.textContent=text
      lastInfo=now
    }
    scene.draw(game,view)
  }
  requestAnimationFrame(frame)
}
void run()
