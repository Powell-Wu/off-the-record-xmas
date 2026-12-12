import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { demo } from '../src/demo.ts'
import { mkdirSync } from 'node:fs'

const base = process.env.PREVIEW_URL || 'http://127.0.0.1:4221/off-the-record-xmas/'
const dir = '.evidence/' + (new URL(base).protocol === 'https:' ? 'public' : 'local')
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile:true, hasTouch:true, deviceScaleFactor:1 })
  const errors = []
  let api = 0
  page.on('request', r => { if (r.url().includes('/api/')) api++ })
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('502')) errors.push(m.text()) })
  page.setDefaultTimeout(15000)
  const click = name => page.getByRole('button', { name, exact:true }).click()
  const shot = async name => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth))
    const overflow = await page.evaluate(() => [...document.querySelectorAll('body,main,.phone,.row,header,footer,.actions')].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className))
    assert.deepEqual(overflow, [], name)
    await page.screenshot({ path: dir + '/' + name + '.png' })
  }
  await page.goto(base)
  await page.waitForSelector('textarea')
  await shot('landing')
  await click('Try the dad example')
  const start = Date.now()
  await click('Send to Sebastian')
  await page.getByText('Noted.', {exact:false}).waitFor()
  const latency = Date.now() - start
  assert.ok(latency < 1000)
  await shot('dm')
  await page.waitForURL('**/c/sample/')
  await page.waitForFunction(() => document.querySelectorAll('.speaker').length >= 2)
  await click('Pause')
  await shot('thread')
  await click('Play')
  await click('Skip to answer')
  await page.waitForSelector('.answer')
  await shot('answer')
  assert.equal(await page.locator('.speaker').count(),18)
  await click('Reveal redaction')
  assert.ok(await page.getByText('[redacted by Sebastian]', {exact:false}).count())
  await click('Replay')
  assert.equal(await page.locator('.answer').count(),0)
  assert.equal(await page.locator('.speaker').count(),1)
  await page.reload()
  await page.waitForSelector('.speaker')
  await page.goto(base + 'advent/1/')
  await click('Skip to end')
  assert.equal(await page.locator('.speaker').count(),26)
  assert.equal(await page.locator('.event').count(),3)
  assert.equal(await page.locator('.answer').count(),0)
  await shot('advent')
  await click('Reveal redaction')
  await page.getByText('i got Sage hehe').waitFor()
  await shot('reveal')
  await page.goto(base+'changelog/')
  await page.waitForSelector('h2')
  await page.goto(base)
  await page.fill('textarea', 'I want to die')
  await click('Send to Sebastian')
  await page.waitForSelector('.care')
  assert.equal(await page.locator('.snow,.stamp,.actions').count(),0)
  await shot('care')
  assert.equal(api,0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(base)
  assert.equal(await page.locator('.snow').isVisible(),false)
  await page.setViewportSize({width:320,height:650})
  await shot('small')
  await page.setViewportSize({width:1360,height:960})
  await shot('desktop')
  console.log('Scripted UI passed. DM confirmation',latency,'ms, API requests',api)
  if (!process.env.PREVIEW_URL) {
    await page.setViewportSize({width:390,height:844})
    const origin = 'http://127.0.0.1:8798'
    await page.goto(origin)
    let tries = 0
    await page.route('**/api/chats', r => ++tries === 1 ?
      r.fulfill({status:502,json:{error:'generation'}}) :
      r.fulfill({status:201,json:{story:demo,id:'a'.repeat(32),expires:Date.now()+86400000}}))
    await click('Try the dad example')
    await click('Send to Sebastian')
    await page.getByRole('alert').waitFor()
    await shot('error')
    await click('Try again')
    await click('Skip to answer')
    await page.waitForSelector('.answer')
    assert.equal(tries,2)
    assert.ok(page.url().endsWith('/c/'+'a'.repeat(32)))
    console.log('Worker UI with mocked 502 then successful retry passed.')
  }
  assert.deepEqual(errors,[])
  console.log('No unexpected browser errors or horizontal overflow.')
} finally { await browser.close() }
