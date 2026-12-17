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
  const idle = await live.locator('#status').textContent()
  current.send('invalid')
  current.send(JSON.stringify({event:'gift',data:{nickname:'gift',comment:'きのこ'}}))
  current.send(JSON.stringify({event:'chat',data:{nickname:'etc',comment:'こんにちは'}}))
  await live.waitForTimeout(1600)
  assert.equal(await live.locator('#status').textContent(),idle)
  current.send(JSON.stringify({event:'chat',data:{nickname:'山田さん',comment:'きのこ'}}))
  current.send(JSON.stringify({event:'chat',data:{user:{nickname:'竹田さん'},comment:'タケノコ'}}))
  await wait(live,'山田さん 竹田さん')
  await live.waitForTimeout(1100)
  await snap(live,'live')
  await live.waitForFunction(()=>!document.querySelector('#status').textContent.includes('きのこ0点 たけのこ0点'))
  await current.close()
  await wait(live,'retrying')
  await wait(live,'connected')
  await live.close()
  console.log('Live event filter, viewer names, scoring and reconnect OK')
  await demo.setViewportSize({width:540,height:960})
  await wait(demo,'第1試合 試合終了',70000)
  await snap(demo,'result')
  await wait(demo,'第2試合 対戦中')
  await demo.waitForTimeout(550)
  await snap(demo,'round2')
  assert.deepEqual(errors,[])
  console.log('60-second match, results and next round OK')
} finally {
  await browser?.close()
  await server.close()
}
