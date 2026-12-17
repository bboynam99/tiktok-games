import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { WebSocketServer } from 'ws'
import { toEntry, type ViewerEvent } from '../src/model'
import { parseTikFinity, TikFinitySource } from '../src/sources'

const chat = (data:unknown) => JSON.stringify({event:'chat',data})
test('TikFinity names, kana normalization and theme-specific commands', () => {
  const event = parseTikFinity(chat({comment:'　ｷﾉｺ ',uniqueId:'abc',nickname:'テスト\n太郎'}))!
  assert.deepEqual(toEntry(event,['きのこ','たけのこ']),{side:0,name:'テスト太郎'})
  const nested = parseTikFinity(chat({comment:'たけのこ',user:{nickname:'竹'}}))!
  assert.deepEqual(toEntry(nested,['きのこ','たけのこ']),{side:1,name:'竹'})
  assert.equal(parseTikFinity(chat({comment:'a',uniqueId:'bob'}))?.name,'bob')
  assert.equal(toEntry({...event,text:'青'},['赤','青'])?.side,1)
  for (const text of ['きのこ派','きのこ たけのこ','たけのこ！','']) {
    assert.equal(toEntry({...event,text},['きのこ','たけのこ']),null)
  }
})

test('unrelated events and invalid input have no effect', () => {
  for(const raw of [null,3,'{','null','{}',chat({comment:12}),chat(null),
    JSON.stringify({event:'gift',data:{comment:'きのこ'}})]) {
    assert.equal(parseTikFinity(raw),null)
  }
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
    client.send(chat({comment:'きのこ',nickname:'視聴者'+(++count)}))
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
