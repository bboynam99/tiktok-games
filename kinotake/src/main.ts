import './style.css'
import { Battle } from './battle'
import { SIDES, toEntry, type Pair } from './model'
import { DemoSource, TikFinitySource } from './sources'
import { forest as theme } from './art/theme'
import { backdrop } from './art/landscape'
import { Scene, type View } from './art/scene'

const element = (id: string) => document.getElementById(id)!
const audio = element('audio')
const pause = element('pause')
const status = element('status')
const live = new URLSearchParams(location.search).get('mode') === 'live'
const commands: Pair<string> = [theme.teams[0].command,theme.teams[1].command]
const view: View = { audio:false, paused:false, pressed:[0,0], connection:live?'connecting':'demo' }
const battle = new Battle()
const source = live ? new TikFinitySource() : new DemoSource(commands)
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
for (const side of SIDES) {
  const button = element(side?'right':'left')
  button.hidden = live
  button.setAttribute('aria-label',commands[side]+'で出撃')
  button.onclick = () => {
    if(view.paused || live) return
    battle.enter({side,name:'あなた'})
    view.pressed[side] = battle.time+155
    beep(340,680,.14)
  }
}

async function run() {
  await Promise.all([
    document.fonts.load('400 34px "Dela Gothic One"','大合戦きのこたけのこ'),
    document.fonts.load('900 17px "M PLUS Rounded 1c"','撃破あa'),
    document.fonts.load('400 53px "Lilita One"','60'),
  ]).catch(() => undefined)
  const scene = new Scene(element('game') as HTMLCanvasElement, theme, !live)
  source.start(event => {
    const entry = toEntry(event,commands)
    if(entry) battle.enter(entry)
  }, state => { view.connection = state })
  let last = performance.now()
  let lastStatus = ''
  let pausedFrame = false
  if (source instanceof DemoSource) source.update(0)
  const frame = (now: number) => {
    const delta = Math.max(0, now-last)
    last = now
    if (view.paused && pausedFrame) {
      requestAnimationFrame(frame)
      return
    }
    pausedFrame = view.paused
    if (!view.paused) {
      const wasResult = battle.result
      const total = battle.score[0]+battle.score[1]
      battle.advance(battle.time+delta)
      if (battle.result && !wasResult) beep(395,1100,.58,.16)
      if (battle.score[0]+battle.score[1]>total) {
        beep(200,48,.18,.16)
        beep(950,330,.1,.07)
      }
      if (!battle.result && source instanceof DemoSource) source.update(battle.time)
    }
    const info = [view.connection,'第'+battle.round+'試合',view.paused?'一時停止中':battle.result?'試合終了':'対戦中',
      commands[0]+battle.score[0]+'点',commands[1]+battle.score[1]+'点',
      ...battle.riders.map(r=>r.name)].join(' ')
    if (info !== lastStatus) {
      status.textContent = info
      lastStatus = info
    }
    scene.draw(battle,view)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
void run()
