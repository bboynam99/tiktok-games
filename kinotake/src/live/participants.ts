import { SIDES, type Side, type Pair, type Viewer, type ViewerEvent } from '../model'

// Adapted from open-block-war src/Components/Team.ts (hasJoinKeyword,
// users, mvpUser) and src/Live/Danmu.ts (Apply). MIT notice in public/.
export function normalize(text: string) {
  return text.normalize('NFKC').trim()
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96))
}

export interface Member extends Viewer {
  side: Side
  sent: number
  kills: number
  damage: number
  contribution: number
  last: number
}

export function compare(a: Member, b: Member) {
  return b.kills-a.kills || b.damage-a.damage || b.sent-a.sent
}

export class Team {
  users = new Set<Member>()
  private leaders: Member[] = []
  private dirty = false
  constructor(private joinCommand: string[]) {}
  hasJoinKeyword(text: string) {
    return this.joinCommand.some(c => c === text)
  }
  credit(user: Member, type: 'sent'|'kills'|'damage', amount=1) {
    user[type] += amount
    user.contribution = user.kills*10 + user.damage + user.sent
    this.users.add(user)
    this.dirty = true
  }
  get top() {
    if (this.dirty) {
      this.leaders = [...this.users].sort(compare).slice(0,3)
      this.dirty = false
    }
    return this.leaders
  }
  get mvpUser() { return this.top[0] }
}

type Limits = {cooldownMs:number; queueLimit:number; batch:number; historyLimit:number}
export class Audience {
  teams: Pair<Team>
  sent = 0
  private viewers = new Map<string,Member>()
  private queue: Member[] = []
  private seen = new Set<string>()
  private history: string[] = []
  private head = 0

  constructor(private commands: Pair<string>, private limits: Limits) {
    this.teams = this.createTeams()
  }

  private createTeams(): Pair<Team> {
    return [new Team([normalize(this.commands[0])]), new Team([normalize(this.commands[1])])]
  }

  reset() {
    this.viewers.clear()
    this.sent=0
    this.teams = this.createTeams()
    this.queue.length = 0
    // Keep bounded message IDs over reconnects and round boundaries.
  }

  get size() { return this.viewers.size }
  get pending() { return this.queue.length }
  find(id: string) { return this.viewers.get(id) }

  accept(event: ViewerEvent, now: number) {
    if (!event.id || event.kind !== 'chat' || event.text.length>128) return false
    const word = normalize(event.text)
    const side = SIDES.find(i=>this.teams[i].hasJoinKeyword(word))
    if (side===undefined) return false
    const key = event.eventId
    if (key) {
      if (this.seen.has(key)) return false
      if (this.history.length===this.limits.historyLimit) this.seen.delete(this.history[this.head])
      this.history[this.head] = key
      this.head = (this.head+1)%this.limits.historyLimit
      this.seen.add(key)
    }
    if (this.pending >= this.limits.queueLimit) return false
    const previous = this.viewers.get(event.id)
    if (previous && (side !== previous.side || now-previous.last < this.limits.cooldownMs)) return false
    const member: Member = previous ?? {id:event.id, name:'', side, sent:0, kills:0, damage:0, contribution:0, last:now}
    const clean = event.name.replace(/[\p{Cc}\p{Bidi_Control}]/gu, '').trim()
    member.name = Array.from(clean).slice(0,40).join('') || 'ななし'
    member.face = event.face ?? member.face
    member.last = now
    this.viewers.set(member.id,member)
    this.queue.push(member)
    return true
  }

  drain(space: number, spawn:(member:Member)=>void) {
    const size = Math.min(this.limits.batch,space,this.queue.length)
    for(let i=0;i<size;i++) {
      const member = this.queue[i]
      spawn(member)
      this.sent++
      this.teams[member.side].credit(member,'sent')
    }
    if(size>0) this.queue.splice(0,size)
  }
}
