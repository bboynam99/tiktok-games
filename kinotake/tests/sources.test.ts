import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { WebSocketServer } from 'ws'
import type { ViewerEvent } from '../src/model'
import { Audience } from '../src/live/participants'
import { stream } from '../src/config'
import { parseTikFinity, TikFinitySource } from '../src/sources'

const chat = (data:unknown) => JSON.stringify({event:'chat',data})
const event=(id:string,text='きのこ',eventId?:string):ViewerEvent=>({kind:'chat',id,text,eventId,name:'同名'})
const roster=()=>new Audience(['きのこ','たけのこ'],stream)

test('TikFinity flat and nested IDs, nicknames, profile images and exact normalized kana',()=>{
  const r=roster()
  const a=parseTikFinity(chat({comment:'　ｷﾉｺ ',userId:'123',uniqueId:'abc',nickname:'テスト\n太郎',msgId:'42'}))!
  assert.equal(a.id,'tiktok:uid:123')
  assert.equal(a.eventId,'42')
  assert.ok(r.accept(a,0))
  assert.equal(r.find(a.id)?.name,'テスト太郎')
  const b=parseTikFinity(chat({comment:' タケノコ',user:{nickname:'竹',id:125,profilePictureUrl:'https://avatar'},common:{msgId:999}}))!
  assert.equal(b.id,'tiktok:uid:125')
  assert.equal(b.eventId,'999')
  assert.ok(r.accept(b,0))
  assert.equal(r.find(b.id)?.face,'https://avatar')
  assert.equal(r.find(b.id)?.side,1)
  const handle=parseTikFinity(chat({comment:'たけのこ',uniqueId:'Bob'}))!
  assert.equal(handle.name,'Bob')
  assert.equal(handle.id,'tiktok:handle:bob')
  const huge=parseTikFinity('{"event":"chat","data":{"userId":7333333333333333333,"comment":"きのこ"}}')
  if(huge) assert.equal(huge.id,'tiktok:uid:7333333333333333333')
})

test('malformed packets, missing identity, gifts and ambiguous commands do not join',()=>{
  const r=roster()
  for(const raw of [null,3,'{','null','{}',chat({comment:12}),chat(null),chat({nickname:'name',comment:'きのこ'}),
    JSON.stringify({event:'gift',data:{userId:10,comment:'きのこ'}})]) assert.equal(parseTikFinity(raw),null)
  for(const text of ['きのこ派','きのこ たけのこ','たけのこ！','','<script>'])assert.equal(r.accept(event('id',text),0),false)
  assert.equal(r.pending,0)
})

test('same display name, different IDs, team lock, cooldown, message replay and new round',()=>{
  const r=roster()
  assert.ok(r.accept(event('01','きのこ','a'),0))
  assert.ok(r.accept(event('02','たけのこ'),0))
  assert.equal(r.accept(event('01'),999),false)
  assert.ok(r.accept(event('01'),1000))
  assert.equal(r.accept(event('01','たけのこ'),2000),false)
  assert.equal(r.accept(event('01','きのこ','a'),3000),false)
  const arrivals:string[]=[]
  r.drain(5,m=>arrivals.push(m.id))
  assert.deepEqual(arrivals,['01','02','01'])
  assert.equal(r.find('01')?.sent,2)
  assert.equal(r.find('02')?.side,1)
  r.reset()
  assert.equal(r.accept(event('01','きのこ','a'),4000),false)
  assert.ok(r.accept(event('01','たけのこ'),4000))
})

test('bounded queue, adjustable throttle, history eviction and spawn batches',()=>{
  const r=new Audience(['赤','青'],{cooldownMs:20,batch:2,queueLimit:3,historyLimit:3})
  for(let n=0;n<3;n++)assert.ok(r.accept(event('x','赤','m'+n),20*n))
  assert.equal(r.accept(event('y','青'),500),false)
  r.drain(10,()=>{})
  assert.equal(r.pending,1)
  assert.equal(r.find('x')?.sent,2)
  assert.ok(r.accept(event('x','赤','m3'),600))
  assert.ok(r.accept(event('x','赤','m0'),700))
  r.drain(1,()=>{})
  assert.equal(r.pending,2)
})

test('per-team MVP, lexicographic tie breaks and contribution',()=>{
  const r=roster()
  for(const id of ['A','B','C','D','E'])r.accept(event(id,id==='E'?'たけのこ':'きのこ'),0)
  r.accept(event('B'),1000)
  r.drain(20,()=>{})
  const t=r.teams[0]
  t.credit(r.find('A')!,'damage',100)
  for(const id of ['B','C','D'])t.credit(r.find(id)!,'kills')
  t.credit(r.find('C')!,'damage',1)
  assert.deepEqual(t.top.map(m=>m.id),['C','B','D'])
  assert.equal(t.mvpUser?.contribution,12)
  assert.equal(r.teams[1].mvpUser?.id,'E')
})

test('local WebSocket chat and reconnect after a dropped connection', {timeout:9000}, async () => {
  const server = new WebSocketServer({port:0,host:'127.0.0.1'})
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const source = new TikFinitySource('ws://127.0.0.1:'+address.port+'/')
  const received: ViewerEvent[] = []
  const states: string[] = []
  let count = 0
  server.on('connection',client => {
    client.send('bad packet')
    client.send(chat({comment:'きのこ',userId:'100',nickname:'視聴者'+(++count)}))
    if(count === 1) client.close()
  })
  try {
    await new Promise<void>((resolve,reject)=>{
      const timeout = setTimeout(()=>{ stop(); reject(new Error('WebSocket timeout')) },6500)
      const stop = source.start(e=>{
        received.push(e)
        if (received.length === 2) {
          clearTimeout(timeout)
          stop()
          resolve()
        }
      },s=>states.push(s))
    })
    assert.deepEqual(received.map(e=>e.name),['視聴者1','視聴者2'])
    assert.deepEqual(states,['connecting','connected','retrying','connecting','connected'])
  } finally {
    for(const client of server.clients) client.terminate()
    server.close()
  }
})
