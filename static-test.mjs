import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const server = await preview({
  base: '/rush/',
  preview: { host: '127.0.0.1', port: 5678 },
})
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const log = { browser: browser.version(), requests: [], grids: [], errors: [] }
p.on('pageerror', (e) => {
  console.log(e)
  log.errors.push(e.message)
})
p.on('request', (r) => log.requests.push(r.url()))
p.on('response', (r) => {
  if (r.status() >= 400) log.errors.push(r.url())
})
let click = (id) =>
  p.locator('[data-act="' + id + '"]').click({ timeout: 60000 })
let snap = (id) =>
  p.screenshot({ path: 'verification/rush-' + id + '.jpg', quality: 91 })
let grid = () => p.locator('main').getAttribute('data-grid')
const wait = (txt) =>
  p.waitForFunction(
    (t) =>
      !document.querySelector('#hud').hidden &&
      document.querySelector('#hint').textContent === t,
    txt,
    { timeout: 90000 },
  )
try {
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    let t = 0
    window.requestAnimationFrame = (f) =>
      raf(() => {
        t = Math.max(t + (window.fast ? 99 : 32), performance.now())
        f(t)
      })
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForFunction(
    () => document.querySelector('video')?.currentTime > 0.6,
  )
  log.duration = await p.locator('video').evaluate((v) => v.duration)
  await snap('home')
  await click('settings')
  await click('reduce')
  await click('back')
  assert.equal(await p.locator('video').count(), 0)
  await click('settings')
  await click('reduce')
  await click('back')
  await click('select')
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('ArrowLeft')
  await p.waitForTimeout(350)
  for (let i of [2, 0, 1]) {
    await click('level' + i)
    assert.equal(
      await p.evaluate(() => localStorage.getItem('corner.rush.ai')),
      String(i),
    )
  }
  await snap('select')
  assert.equal(await p.locator('.card').count(), 5)
  assert.ok(!log.requests.some((u) => u.includes('.glb')))
  for (let [i, id] of [
    'garage',
    'market',
    'office',
    'airport',
    'summit',
  ].entries()) {
    await click('map' + i)
    let begin = log.requests.length
    if (!i) await p.keyboard.press('Enter')
    else await click('load')
    await wait('3')
    if (!i) await snap('grid')
    let line = await grid()
    console.log(id, line)
    log.grids.push([id, line])
    assert.equal(line.split(',').length, 6)
    assert.ok(
      log.requests
        .slice(begin)
        .some((u) => u.includes('/' + id + '/visual.glb')),
    )
    assert.ok(
      log.requests
        .slice(begin)
        .filter((u) => u.includes('/tracks/'))
        .every((u) => u.includes('/' + id + '/')),
    )
    await wait('2')
    assert.ok((await p.locator('#reveal').textContent()).length > 3)
    if (!i) await snap('reveal')
    await wait('GO!')
    await p.keyboard.down('w')
    await p.waitForFunction(() =>
      document.querySelector('#score').textContent.includes('00:01'),
    )
    await snap(id)
    if (i >= 3) {
      await p.evaluate(() => (window.fast = true))
      await p.waitForSelector('.finish', { timeout: 210000 })
      await snap('finish-' + id)
      log.result = await p.locator('body').innerText()
      if (i === 3) {
        log.boarding = log.result
        assert.match(log.result, /成功登機/)
      }
      console.log(log.result)
      assert.ok(
        await p.evaluate(
          (key) =>
            +localStorage.getItem('corner.rush.' + key + '.v2.1.total') > 0,
          id,
        ),
      )
    } else {
      await p.keyboard.down('Space')
      await p.keyboard.down('d')
      await p.waitForTimeout(170)
      await p.keyboard.up('d')
      await p.keyboard.up('Space')
      await p.keyboard.press('r')
      await p.evaluate(() => dispatchEvent(new Event('blur')))
      await p.waitForSelector('.pause')
      await click('resume')
      await p.keyboard.press('Escape')
    }
    await p.evaluate(() => (window.fast = false))
    await click('start')
    await p.keyboard.up('w')
    await wait('3')
    assert.equal(await grid(), line)
    assert.ok((await p.locator('#power').innerText()).includes('0 km/h'))
    await p.keyboard.press('Escape')
    await click('select')
  }
  assert.ok(!log.requests.some((u) => /shibuya|plateau|tokyo|coast/i.test(u)))
  assert.equal(log.errors.length, 0)
  console.log('PASS')
} finally {
  fs.writeFileSync('docs/browser-results.json', JSON.stringify(log, null, 2))
  await browser.close()
  server.httpServer.close()
}
