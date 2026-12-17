// Run against the production build under a nested Pages path. The live test
// intercepts the socket locally and never contacts an actual stream.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'

await mkdir('.qa',{recursive:true})
const base = '/tiktok-games/kinotake/'
const server = await preview({base,preview:{host:'127.0.0.1'}})
const url = 'http://127.0.0.1:'+server.httpServer.address().port+base
let browser
try {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || undefined})
  const errors = []
  const open = async (width,height,query='') => {
    const page = await browser.newPage({viewport:{width,height}})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if (r.status()>=400) errors.push(r.url())})
    if (!query) page.on('websocket',ws=>errors.push('DEMO opened '+ws.url()))
    return page
  }
  const wait = (page,text,timeout=7000) => page.waitForFunction(
    text=>document.querySelector('#status').textContent.includes(text),text,{timeout})
  const snap = (page,name) => page.screenshot({path:'.qa/'+name+'.png'})
  const demo = await open(1366,768)
  await demo.goto(url)
  await wait(demo,'demo 第1試合 対戦中')
  await demo.waitForTimeout(520)
  await snap(demo,'desktop')
  await demo.locator('#pause').click()
  await wait(demo,'一時停止中')
  await snap(demo,'pause')
  const frame = () => demo.locator('#game').evaluate(canvas=>canvas.toDataURL())
  const still = await frame()
  await demo.waitForTimeout(350)
  assert.ok(still === await frame(), 'paused canvas must remain still')
  await demo.getByRole('button',{name:'再開'}).click()
  await demo.locator('#audio').click()
  assert.equal(await demo.locator('#audio').getAttribute('aria-pressed'),'true')
  await demo.locator('#left').click()
  await wait(demo,'あなた')
  await demo.locator('#right').click()
  await demo.waitForFunction(()=>document.querySelector('#status').textContent.split('あなた').length>=3)
  await demo.setViewportSize({width:390,height:844})
  const bounds = await demo.locator('#game').boundingBox()
  assert.ok(Math.abs(bounds.width/bounds.height-9/16)<.001)
  await snap(demo,'portrait')
  console.log('Demo, pause / resume, sound, both teams and portrait OK')

  const live = await open(540,960,'live')
  let current
  await live.routeWebSocket('ws://localhost:21213/',socket=>{current=socket})
  await live.goto(url+'?mode=live')
  await wait(live,'connected')
  assert.equal(await live.locator('#left').isVisible(),false)
  assert.equal(await live.locator('#right').isVisible(),false)
  assert.equal(await live.locator('#demo').isVisible(),false)
  const send=data=>current.send(JSON.stringify({event:'chat',data}))
  current.send('invalid')
  current.send(JSON.stringify({event:'gift',data:{nickname:'gift',userId:'gift',comment:'きのこ'}}))
  send({nickname:'etc',userId:1,comment:'こんにちは'})
  await live.waitForTimeout(350)
  assert.ok((await live.locator('#status').textContent()).includes('参加0人 出撃0'))
  send({userId:'120',nickname:'山田さん',comment:'きのこ',msgId:'m1'})
  send({user:{id:'123',nickname:'竹田さん'},comment:'ﾀｹﾉｺ'})
  send({userId:'120',nickname:'山田さん',comment:'きのこ'})
  await wait(live,'山田さん')
  await wait(live,'竹田さん')
  await wait(live,'参加2人 出撃2')
  await snap(live,'live')
  await live.waitForTimeout(1100)
  send({userId:'120',nickname:'山田さん',comment:'たけのこ'})
  send({userId:'120',nickname:'山田さん',comment:'きのこ',msgId:'m1'})
  send({userId:'120',nickname:'山田さん',comment:'  キノコ ',msgId:'m2'})
  await wait(live,'参加2人 出撃3')
  await current.close()
  await wait(live,'retrying')
  await wait(live,'connected')
  await wait(live,'参加2人 出撃3')
  for(let i=0;i<150;i++)send({userId:'user'+i,nickname:'増援'+i,comment:'きのこ'})
  await wait(live,'参加152人 出撃153')
  await snap(live,'reinforcements')
  console.log('Mock WS, real-only mode, names, rate, replay, team lock and reconnect OK')
  await demo.setViewportSize({width:540,height:960})
  await snap(demo,'combat')
  await wait(live,'第1試合 試合終了',55000)
  await snap(live,'result-live')
  await wait(live,'第2試合 対戦中')
  await wait(live,'参加0人 出撃0')
  send({userId:'120',nickname:'山田さん',comment:'たけのこ',msgId:'m3'})
  await wait(live,'参加1人 出撃1')
  await live.close()
  await wait(demo,'試合終了',195000)
  await snap(demo,'result')
  await wait(demo,'対戦中')
  await demo.waitForTimeout(750)
  await snap(demo,'round2')
  assert.deepEqual(errors,[])
  console.log('Both round transitions, MVP screen and reset OK')
} finally {
  await browser?.close()
  await server.close()
}
