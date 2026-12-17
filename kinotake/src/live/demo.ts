import { SIDES, type Pair, type ViewerEvent, type ViewerSource } from '../model'

const names = ['ひなた','おもち','ポン太','ねこまる','ゆず','そら','あおい','ハル','りんご','さくら',
  'もも','こむぎ','タロウ','のん','うさ吉','くるみ','ナナ','リク','茶々','まめ','やまと','つき','みるく','ぺんた',
  'たま','ユイ','こはく','ミント','マロン','トラ','あんず','まる','おかか','らむね','あずき','もなか']

export class DemoSource implements ViewerSource {
  private emit?: (event: ViewerEvent) => void
  private next = 0
  private phase = Math.random()*Math.PI*2
  private cursor = [0,0]
  constructor(private commands: Pair<string>) {}
  start(send: (event: ViewerEvent) => void, status: (state: 'demo') => void) {
    status('demo')
    this.emit = send
    return () => { this.emit = undefined }
  }
  // Alternate the stronger wave, with occasional extra reinforcements.
  update(time: number) {
    if (time<this.next) return
    const push = Math.sin(time/2800+this.phase)>0 ? 0 : 1
    for (const side of SIDES) {
      const count = (side===push ? 4 : 2)+Math.floor(Math.random()*3)
      for(let i=0;i<count;i++) {
        const n = (this.cursor[side]++*2+side)%names.length
        this.emit?.({kind:'chat',id:'demo:'+n,name:names[n],text:this.commands[side]})
      }
    }
    this.next = time+850+Math.random()*380
  }
}
