import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir,writeFile } from 'node:fs/promises'
import { cpus,release,totalmem,platform } from 'node:os'
import assert from 'node:assert/strict'

await mkdir('.qa',{recursive:true})
const server=await preview({preview:{host:'127.0.0.1'}})
let browser
try {
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-precise-memory-info']})
  const page=await browser.newPage({viewport:{width:1080,height:1920}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('対戦中'))
  const system={platform:platform(),release:release(),cpu:cpus()[0].model,ramGiB:Math.round(totalmem()/2**30),
    browser:browser.version(),node:process.version,viewport:page.viewportSize(),renderer:await page.evaluate(()=>{
      const gl=document.createElement('canvas').getContext('webgl')
      const debug=gl?.getExtension('WEBGL_debug_renderer_info')
      return debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown'
    })}
  console.log(system)
  const samples=[]
  for(const count of [100,500,1000]){
    await page.locator('#demo').click()
    if(count===100)await page.screenshot({path:'.qa/menu.png'})
    await page.locator('[data-load="'+count+'"]').click()
    await page.waitForFunction(n=>document.querySelector('#status').textContent.includes(n/2+'体'),count)
    await page.waitForTimeout(4500)
    await page.locator('#game').screenshot({path:'.qa/load-'+count+'.png'})
    const result=await page.evaluate(duration=>new Promise(resolve=>{
      const intervals=[],heap=[]
      let start,last,sample=0
      function frame(now){
        if(start===undefined){start=last=now}
        else intervals.push(now-last)
        last=now
        if(now-sample>=250){
          heap.push(performance.memory.usedJSHeapSize/1048576)
          sample=now
        }
        const elapsed=now-start
        if(elapsed<duration)return requestAnimationFrame(frame)
        intervals.sort((a,b)=>a-b)
        resolve({elapsed,frames:intervals.length,fps:intervals.length*1000/elapsed,
          p95ms:intervals[Math.floor(intervals.length*.95)],minHeap:Math.min(...heap),maxHeap:Math.max(...heap)})
      }
      requestAnimationFrame(frame)
    }),Number(process.env.SAMPLE_MS??15000))
    assert.ok((await page.locator('#status').textContent()).includes(count/2+'体'))
    samples.push({count,...result})
    console.log(samples.at(-1))
  }
  await page.locator('#demo').click()
  await page.locator('#reset').click()
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('+1'))
  assert.deepEqual(errors,[])
  await writeFile('.qa/benchmark.json',JSON.stringify({system,samples},null,2))
}finally{
  await browser?.close()
  await server.close()
}
